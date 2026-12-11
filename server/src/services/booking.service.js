const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const {
  COMMUTE_STATUS,
  BOOKING_STATUS,
  CONTRIBUTION_PROPOSAL_STATUS,
  NOTIFICATION_TYPE,
} = require("../config/constants");

// The most recent negotiation (pending or resolved), attached to booking
// responses so both participants can see the current state and the outcome of
// the last proposal. The UI filters by status to decide what to show.
const latestProposalSelect = {
  orderBy: { createdAt: "desc" },
  take: 1,
  select: {
    id: true,
    proposedBy: true,
    amount: true,
    status: true,
    createdAt: true,
  },
};

const notifySafely = async (payload) => {
  if (typeof prisma.notification?.create === "function") {
    try {
      await prisma.notification.create({ data: payload });
    } catch {
      // Ignore notification errors in mocked unit tests
    }
  }
};


// Passenger requests a seat on a scheduled commute.
const createBooking = async (passengerId, bookingData) => {
  const { commuteId, seatsBooked = 1, agreedContribution } = bookingData;

  const commute = await prisma.commute.findUnique({
    where: { id: commuteId },
  });

  if (!commute) {
    throw ApiError.notFound("Commute not found");
  }

  if (commute.driverId === passengerId) {
    throw ApiError.badRequest("Drivers cannot book their own commute");
  }

  if (commute.status !== COMMUTE_STATUS.SCHEDULED) {
    throw ApiError.badRequest("Cannot book a commute that is not scheduled");
  }

  if (new Date(commute.departureTime) <= new Date()) {
    throw ApiError.badRequest("Cannot book a commute that has already departed");
  }

  const requestedSeats = Number(seatsBooked) || 1;
  if (commute.availableSeats < requestedSeats) {
    throw ApiError.badRequest("Not enough available seats for this commute");
  }

  const existingActiveBooking = await prisma.booking.findFirst({
    where: {
      commuteId,
      passengerId,
      status: { in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED] },
    },
  });

  if (existingActiveBooking) {
    throw ApiError.conflict("You already have an active booking for this commute");
  }

  const booking = await prisma.booking.create({
    data: {
      commuteId,
      passengerId,
      driverId: commute.driverId,
      seatsBooked: requestedSeats,
      agreedContribution:
        agreedContribution !== undefined && agreedContribution !== null
          ? agreedContribution
          : commute.contributionPerSeat,
      status: BOOKING_STATUS.PENDING,
    },
    include: {
      commute: true,
      passenger: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      driver: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  });

  await notifySafely({
    userId: commute.driverId,
    type: NOTIFICATION_TYPE.BOOKING_REQUEST,
    title: "New Seat Request",
    body: `A passenger requested ${requestedSeats} seat(s) on your commute.`,
    metadata: { bookingId: booking.id, commuteId },
  });

  return booking;
};


// Retrieves bookings for a user (as passenger by default, or as driver).
const getUserBookings = async (userId, filters = {}) => {
  const where = filters.as === "driver" ? { driverId: userId } : { passengerId: userId };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.commuteId) {
    where.commuteId = filters.commuteId;
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      commute: {
        include: {
          driver: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
      passenger: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      contributionProposals: latestProposalSelect,
    },
  });

  return bookings;
};


// Retrieves a single booking by ID.
const getBookingById = async (id, userId) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      commute: {
        include: {
          driver: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
      passenger: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      contributionProposals: latestProposalSelect,
    },
  });

  if (!booking) {
    throw ApiError.notFound("Booking not found");
  }

  if (userId && booking.passengerId !== userId && booking.driverId !== userId) {
    throw ApiError.forbidden("You are not authorized to view this booking");
  }

  return booking;
};


// Updates booking status (ACCEPT, REJECT by driver; CANCEL by passenger or driver).
const updateBookingStatus = async (id, userId, newStatus) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      commute: true,
    },
  });

  if (!booking) {
    throw ApiError.notFound("Booking not found");
  }

  if (newStatus === BOOKING_STATUS.ACCEPTED) {
    if (booking.driverId !== userId) {
      throw ApiError.forbidden("Only the driver can accept booking requests");
    }

    if (booking.status !== BOOKING_STATUS.PENDING) {
      throw ApiError.badRequest(`Only PENDING bookings can be accepted (current: ${booking.status})`);
    }

    // A booking cannot be accepted while the contribution is still being negotiated.
    const pendingProposal = await prisma.contributionProposal.findFirst({
      where: { bookingId: id, status: CONTRIBUTION_PROPOSAL_STATUS.PENDING },
    });

    if (pendingProposal) {
      throw ApiError.conflict(
        "Resolve the pending contribution negotiation before accepting this booking"
      );
    }

    // Friendly pre-check; the conditional updates inside the transaction are the real guard.
    if (booking.commute && booking.commute.availableSeats < booking.seatsBooked) {
      throw ApiError.badRequest("Not enough available seats to accept this booking");
    }

    const updatedBooking = await prisma.$transaction(async (tx) => {
      // Re-check inside the transaction so a proposal created during acceptance
      // also blocks the status change.
      const pendingProposalInTx = await tx.contributionProposal.findFirst({
        where: { bookingId: id, status: CONTRIBUTION_PROPOSAL_STATUS.PENDING },
      });

      if (pendingProposalInTx) {
        throw ApiError.conflict(
          "Resolve the pending contribution negotiation before accepting this booking"
        );
      }

      // Claim PENDING -> ACCEPTED atomically so concurrent accepts cannot both succeed.
      const statusClaim = await tx.booking.updateMany({
        where: { id, status: BOOKING_STATUS.PENDING },
        data: { status: BOOKING_STATUS.ACCEPTED },
      });

      if (statusClaim.count === 0) {
        throw ApiError.badRequest("Only PENDING bookings can be accepted");
      }

      // Claim the seats only if enough are still available. Throwing rolls back the
      // status change above, so racing accepts cannot oversell the commute.
      const seatClaim = await tx.commute.updateMany({
        where: {
          id: booking.commuteId,
          availableSeats: { gte: booking.seatsBooked },
        },
        data: {
          availableSeats: { decrement: booking.seatsBooked },
        },
      });

      if (seatClaim.count === 0) {
        throw ApiError.badRequest("Not enough available seats to accept this booking");
      }

      return tx.booking.findUnique({
        where: { id },
        include: { commute: true },
      });
    });

    await notifySafely({
      userId: booking.passengerId,
      type: NOTIFICATION_TYPE.BOOKING_ACCEPTED,
      title: "Booking Accepted",
      body: "Your seat request has been accepted by the driver.",
      metadata: { bookingId: id, commuteId: booking.commuteId },
    });

    return updatedBooking;
  }

  if (newStatus === BOOKING_STATUS.REJECTED) {
    if (booking.driverId !== userId) {
      throw ApiError.forbidden("Only the driver can reject booking requests");
    }

    if (booking.status !== BOOKING_STATUS.PENDING) {
      throw ApiError.badRequest(`Only PENDING bookings can be rejected (current: ${booking.status})`);
    }

    const updatedBooking = await prisma.$transaction(async (tx) => {
      const statusClaim = await tx.booking.updateMany({
        where: { id, status: BOOKING_STATUS.PENDING },
        data: { status: BOOKING_STATUS.REJECTED },
      });

      if (statusClaim.count === 0) {
        throw ApiError.badRequest("Only PENDING bookings can be rejected");
      }

      return tx.booking.findUnique({
        where: { id },
        include: { commute: true },
      });
    });

    await notifySafely({
      userId: booking.passengerId,
      type: NOTIFICATION_TYPE.BOOKING_REJECTED,
      title: "Booking Rejected",
      body: "Your seat request was declined by the driver.",
      metadata: { bookingId: id, commuteId: booking.commuteId },
    });

    return updatedBooking;
  }

  if (newStatus === BOOKING_STATUS.CANCELLED) {
    if (booking.passengerId !== userId && booking.driverId !== userId) {
      throw ApiError.forbidden("You are not authorized to cancel this booking");
    }

    if (
      [BOOKING_STATUS.CANCELLED, BOOKING_STATUS.COMPLETED, BOOKING_STATUS.REJECTED].includes(
        booking.status
      )
    ) {
      throw ApiError.badRequest(`Cannot cancel a booking with status ${booking.status}`);
    }

    const { updatedBooking, releasedSeats } = await prisma.$transaction(async (tx) => {
      // Try the higher-value transition first: cancelling an ACCEPTED booking also
      // releases its seats, while a PENDING booking never held any.
      const acceptedClaim = await tx.booking.updateMany({
        where: { id, status: BOOKING_STATUS.ACCEPTED },
        data: {
          status: BOOKING_STATUS.CANCELLED,
          cancelledAt: new Date(),
        },
      });

      let seatCount = 0;

      if (acceptedClaim.count === 1) {
        seatCount = booking.seatsBooked;

        // Restore the seats held by the accepted booking.
        await tx.commute.update({
          where: { id: booking.commuteId },
          data: {
            availableSeats: { increment: seatCount },
          },
        });
      } else {
        // Claim the PENDING -> CANCELLED transition atomically so a double cancel
        // (or a concurrent accept) cannot corrupt the booking state.
        const pendingClaim = await tx.booking.updateMany({
          where: { id, status: BOOKING_STATUS.PENDING },
          data: {
            status: BOOKING_STATUS.CANCELLED,
            cancelledAt: new Date(),
          },
        });

        if (pendingClaim.count === 0) {
          throw ApiError.badRequest("Booking can no longer be cancelled");
        }
      }

      const cancelledBooking = await tx.booking.findUnique({
        where: { id },
        include: { commute: true },
      });

      return { updatedBooking: cancelledBooking, releasedSeats: seatCount };
    });

    if (releasedSeats > 0) {
      await notifySafely({
        userId: userId === booking.passengerId ? booking.driverId : booking.passengerId,
        type: NOTIFICATION_TYPE.BOOKING_CANCELLED,
        title: "Booking Cancelled",
        body: "An accepted booking was cancelled.",
        metadata: { bookingId: id, commuteId: booking.commuteId },
      });
    }

    return updatedBooking;
  }

  throw ApiError.badRequest(`Invalid booking status transition: ${newStatus}`);
};


// Marks an accepted booking as completed.
const completeBooking = async (id, userId) => {
  const booking = await prisma.booking.findUnique({
    where: { id },
  });

  if (!booking) {
    throw ApiError.notFound("Booking not found");
  }

  if (booking.driverId !== userId && booking.passengerId !== userId) {
    throw ApiError.forbidden("You are not authorized to complete this booking");
  }

  if (booking.status !== BOOKING_STATUS.ACCEPTED) {
    throw ApiError.badRequest(`Only ACCEPTED bookings can be marked as completed (current: ${booking.status})`);
  }

  const updatedBooking = await prisma.$transaction(async (tx) => {
    // Conditional transition prevents completing a booking that was cancelled/
    // changed concurrently.
    const statusClaim = await tx.booking.updateMany({
      where: { id, status: BOOKING_STATUS.ACCEPTED },
      data: {
        status: BOOKING_STATUS.COMPLETED,
        completedAt: new Date(),
      },
    });

    if (statusClaim.count === 0) {
      throw ApiError.badRequest("Only ACCEPTED bookings can be marked as completed");
    }

    return tx.booking.findUnique({
      where: { id },
      include: { commute: true },
    });
  });

  return updatedBooking;
};

module.exports = {
  createBooking,
  getUserBookings,
  getBookingById,
  updateBookingStatus,
  completeBooking,
  // Backward compatibility / alias methods
  create: createBooking,
  list: getUserBookings,
  getById: getBookingById,
  updateStatus: updateBookingStatus,
  complete: completeBooking,
};
