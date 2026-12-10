// server/src/services/rideOffer.service.js
// OWNER: Member 3
// Business logic for driver ride offers, passenger responses, and booking integration.

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const {
  RIDE_OFFER_STATUS,
  RIDE_REQUEST_STATUS,
  BOOKING_STATUS,
  COMMUTE_STATUS,
  VEHICLE_TYPE,
  NOTIFICATION_TYPE,
} = require("../config/constants");

const notifySafely = async (payload) => {
  if (typeof prisma.notification?.create === "function") {
    try {
      await prisma.notification.create({ data: payload });
    } catch {
      // Ignore notification errors in mocked unit tests
    }
  }
};

/**
 * Driver creates a ride offer for a passenger ride request.
 */
const createRideOffer = async (driverId, offerData) => {
  const { rideRequestId, proposedContrib, commuteId, message } = offerData;

  const rideRequest = await prisma.rideRequest.findUnique({
    where: { id: rideRequestId },
  });

  if (!rideRequest) {
    throw ApiError.notFound("Ride request not found");
  }

  if (rideRequest.passengerId === driverId) {
    throw ApiError.badRequest("Drivers cannot make offers on their own ride requests");
  }

  if (
    ![RIDE_REQUEST_STATUS.OPEN, RIDE_REQUEST_STATUS.OFFER_RECEIVED].includes(rideRequest.status)
  ) {
    throw ApiError.badRequest("Cannot make an offer on an inactive or confirmed ride request");
  }

  if (new Date(rideRequest.desiredDeparture) <= new Date()) {
    throw ApiError.badRequest("Cannot make an offer on a past ride request");
  }

  const existingPendingOffer = await prisma.rideOffer.findFirst({
    where: {
      rideRequestId,
      driverId,
      status: RIDE_OFFER_STATUS.PENDING,
    },
  });

  if (existingPendingOffer) {
    throw ApiError.conflict("You already have a pending offer for this ride request");
  }

  if (commuteId) {
    const commute = await prisma.commute.findUnique({
      where: { id: commuteId },
    });

    if (!commute) {
      throw ApiError.notFound("Commute not found");
    }

    if (commute.driverId !== driverId) {
      throw ApiError.forbidden("You can only link your own commute");
    }

    if (commute.status !== COMMUTE_STATUS.SCHEDULED) {
      throw ApiError.badRequest("Linked commute must be scheduled");
    }

    if (commute.availableSeats < 1) {
      throw ApiError.badRequest("Linked commute has no available seats remaining");
    }
  }

  const [offer] = await prisma.$transaction([
    prisma.rideOffer.create({
      data: {
        driverId,
        rideRequestId,
        commuteId: commuteId || null,
        proposedContrib,
        message: message || null,
        status: RIDE_OFFER_STATUS.PENDING,
      },
      include: {
        driver: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
        rideRequest: true,
      },
    }),
    prisma.rideRequest.update({
      where: { id: rideRequestId },
      data: { status: RIDE_REQUEST_STATUS.OFFER_RECEIVED },
    }),
  ]);

  await notifySafely({
    userId: rideRequest.passengerId,
    type: NOTIFICATION_TYPE.OFFER_RECEIVED,
    title: "New Ride Offer",
    body: `A driver offered a ride for ₹${proposedContrib}.`,
    metadata: { offerId: offer.id, rideRequestId },
  });

  return offer;
};

/**
 * Retrieves all offers made by a driver.
 */
const getDriverOffers = async (driverId, filters = {}) => {
  const where = { driverId };

  if (filters.status) {
    where.status = filters.status;
  }

  const offers = await prisma.rideOffer.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      rideRequest: {
        include: {
          passenger: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });

  return offers;
};

/**
 * Retrieves all offers received for a specific ride request.
 */
const getOffersForRequest = async (rideRequestId, userId) => {
  const rideRequest = await prisma.rideRequest.findUnique({
    where: { id: rideRequestId },
  });

  if (!rideRequest) {
    throw ApiError.notFound("Ride request not found");
  }

  const where = { rideRequestId };

  // If user is not the passenger, only show the user's own offer (if any)
  if (rideRequest.passengerId !== userId) {
    where.driverId = userId;
  }

  const offers = await prisma.rideOffer.findMany({
    where,
    orderBy: { createdAt: "desc" },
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
  });

  return offers;
};

/**
 * Retrieves a single ride offer by ID.
 */
const getRideOfferById = async (id, userId) => {
  const offer = await prisma.rideOffer.findUnique({
    where: { id },
    include: {
      driver: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
      rideRequest: {
        include: {
          passenger: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
            },
          },
        },
      },
    },
  });

  if (!offer) {
    throw ApiError.notFound("Ride offer not found");
  }

  if (userId && offer.driverId !== userId && offer.rideRequest.passengerId !== userId) {
    throw ApiError.forbidden("You are not authorized to view this ride offer");
  }

  return offer;
};

/**
 * Passenger accepts or rejects an offer on their ride request.
 * On acceptance: integrates with Booking workflow and prevents overbooking.
 */
const respondToOffer = async (offerId, passengerId, status) => {
  const offer = await prisma.rideOffer.findUnique({
    where: { id: offerId },
    include: {
      rideRequest: true,
      driver: true,
    },
  });

  if (!offer) {
    throw ApiError.notFound("Ride offer not found");
  }

  if (offer.rideRequest.passengerId !== passengerId) {
    throw ApiError.forbidden("Only the passenger who created the ride request can respond to this offer");
  }

  if (offer.status !== RIDE_OFFER_STATUS.PENDING) {
    throw ApiError.badRequest(`Cannot respond to an offer with status ${offer.status}`);
  }

  if (
    ![RIDE_REQUEST_STATUS.OPEN, RIDE_REQUEST_STATUS.OFFER_RECEIVED].includes(offer.rideRequest.status)
  ) {
    throw ApiError.badRequest("Ride request is no longer active");
  }

  if (status === RIDE_OFFER_STATUS.REJECTED) {
    const remainingPendingOffers = await prisma.rideOffer.findMany({
      where: {
        rideRequestId: offer.rideRequestId,
        status: RIDE_OFFER_STATUS.PENDING,
        id: { not: offerId },
      },
    });

    const rejectSteps = [
      prisma.rideOffer.update({
        where: { id: offerId },
        data: { status: RIDE_OFFER_STATUS.REJECTED },
      }),
    ];

    if (
      remainingPendingOffers.length === 0 &&
      offer.rideRequest.status === RIDE_REQUEST_STATUS.OFFER_RECEIVED
    ) {
      rejectSteps.push(
        prisma.rideRequest.update({
          where: { id: offer.rideRequestId },
          data: { status: RIDE_REQUEST_STATUS.OPEN },
        })
      );
    }

    const [updatedOffer] = await prisma.$transaction(rejectSteps);

    await notifySafely({
      userId: offer.driverId,
      type: NOTIFICATION_TYPE.OFFER_REJECTED,
      title: "Ride Offer Declined",
      body: "The passenger declined your ride offer.",
      metadata: { offerId, rideRequestId: offer.rideRequestId },
    });

    return updatedOffer;
  }

  if (status === RIDE_OFFER_STATUS.ACCEPTED) {
    // Friendly pre-checks; the conditional updates inside the transaction are the
    // real guard against racing acceptances.
    if (offer.commuteId) {
      const commute = await prisma.commute.findUnique({
        where: { id: offer.commuteId },
      });

      if (!commute || commute.status !== COMMUTE_STATUS.SCHEDULED) {
        throw ApiError.badRequest("Linked commute is no longer available");
      }

      if (commute.availableSeats < 1) {
        throw ApiError.badRequest("Linked commute has no available seats remaining");
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      // Claim PENDING -> ACCEPTED atomically so the same offer cannot be accepted twice.
      const offerClaim = await tx.rideOffer.updateMany({
        where: { id: offerId, status: RIDE_OFFER_STATUS.PENDING },
        data: { status: RIDE_OFFER_STATUS.ACCEPTED },
      });

      if (offerClaim.count === 0) {
        throw ApiError.badRequest("Offer is no longer pending");
      }

      const requestClaim = await tx.rideRequest.updateMany({
        where: {
          id: offer.rideRequestId,
          status: { in: [RIDE_REQUEST_STATUS.OPEN, RIDE_REQUEST_STATUS.OFFER_RECEIVED] },
        },
        data: { status: RIDE_REQUEST_STATUS.BOOKING_CONFIRMED },
      });

      if (requestClaim.count === 0) {
        throw ApiError.badRequest("Ride request is no longer active");
      }

      let targetCommuteId = offer.commuteId;

      if (targetCommuteId) {
        // Claim one seat atomically; throwing rolls back the status changes above.
        const seatClaim = await tx.commute.updateMany({
          where: {
            id: targetCommuteId,
            status: COMMUTE_STATUS.SCHEDULED,
            availableSeats: { gte: 1 },
          },
          data: { availableSeats: { decrement: 1 } },
        });

        if (seatClaim.count === 0) {
          throw ApiError.badRequest("Linked commute is no longer available");
        }
      } else {
        // Connect to booking workflow: create a scheduled commute for the journey
        const autoCommute = await tx.commute.create({
          data: {
            driverId: offer.driverId,
            origin: offer.rideRequest.origin,
            destination: offer.rideRequest.destination,
            departureTime: offer.rideRequest.desiredDeparture,
            vehicleType: offer.rideRequest.vehiclePreference || VEHICLE_TYPE.CAR,
            totalSeats: 1,
            availableSeats: 0,
            contributionPerSeat: offer.proposedContrib,
            status: COMMUTE_STATUS.SCHEDULED,
            notes: "Generated from accepted ride offer",
          },
        });
        targetCommuteId = autoCommute.id;
      }

      const booking = await tx.booking.create({
        data: {
          commuteId: targetCommuteId,
          passengerId: offer.rideRequest.passengerId,
          driverId: offer.driverId,
          status: BOOKING_STATUS.ACCEPTED,
          agreedContribution: offer.proposedContrib,
          seatsBooked: 1,
        },
      });

      // Auto-reject any other pending offers on this ride request
      await tx.rideOffer.updateMany({
        where: {
          rideRequestId: offer.rideRequestId,
          id: { not: offerId },
          status: RIDE_OFFER_STATUS.PENDING,
        },
        data: { status: RIDE_OFFER_STATUS.REJECTED },
      });

      const updatedOffer = await tx.rideOffer.findUnique({ where: { id: offerId } });

      return { offer: updatedOffer, booking };
    });

    await notifySafely({
      userId: offer.driverId,
      type: NOTIFICATION_TYPE.OFFER_ACCEPTED,
      title: "Ride Offer Accepted",
      body: "Your ride offer was accepted and a booking has been confirmed.",
      metadata: { offerId, bookingId: result.booking.id, rideRequestId: offer.rideRequestId },
    });

    return result;
  }

  throw ApiError.badRequest(`Invalid status: ${status}`);
};

/**
 * Driver withdraws their pending ride offer.
 */
const withdrawOffer = async (offerId, driverId) => {
  const offer = await prisma.rideOffer.findUnique({
    where: { id: offerId },
    include: { rideRequest: true },
  });

  if (!offer) {
    throw ApiError.notFound("Ride offer not found");
  }

  if (offer.driverId !== driverId) {
    throw ApiError.forbidden("You are not authorized to withdraw this offer");
  }

  if (offer.status !== RIDE_OFFER_STATUS.PENDING) {
    throw ApiError.badRequest(`Cannot withdraw an offer with status ${offer.status}`);
  }

  const remainingPendingOffers = await prisma.rideOffer.findMany({
    where: {
      rideRequestId: offer.rideRequestId,
      status: RIDE_OFFER_STATUS.PENDING,
      id: { not: offerId },
    },
  });

  const withdrawSteps = [
    prisma.rideOffer.update({
      where: { id: offerId },
      data: { status: RIDE_OFFER_STATUS.WITHDRAWN },
    }),
  ];

  if (
    remainingPendingOffers.length === 0 &&
    offer.rideRequest?.status === RIDE_REQUEST_STATUS.OFFER_RECEIVED
  ) {
    withdrawSteps.push(
      prisma.rideRequest.update({
        where: { id: offer.rideRequestId },
        data: { status: RIDE_REQUEST_STATUS.OPEN },
      })
    );
  }

  const [withdrawnOffer] = await prisma.$transaction(withdrawSteps);

  return withdrawnOffer;
};

module.exports = {
  createRideOffer,
  getDriverOffers,
  getOffersForRequest,
  getRideOfferById,
  respondToOffer,
  withdrawOffer,
  // Backward compatibility / alias methods
  create: createRideOffer,
  list: getDriverOffers,
  getById: getRideOfferById,
  respond: respondToOffer,
  withdraw: withdrawOffer,
};
