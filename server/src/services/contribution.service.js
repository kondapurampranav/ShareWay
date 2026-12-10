// server/src/services/contribution.service.js
// OWNER: Member 3

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const {
  BOOKING_STATUS,
  CONTRIBUTION_PROPOSAL_STATUS,
  NOTIFICATION_TYPE,
} = require("../config/constants");

const notifySafely = async (payload) => {
  if (typeof prisma.notification?.create === "function") {
    try {
      await prisma.notification.create({ data: payload });
    } catch {
      // Do not fail core transaction if notification insert is unavailable in unit mocks
    }
  }
};

/**
 * Passenger or driver proposes a negotiated contribution amount for an active booking.
 */
const proposeContribution = async (bookingId, userId, amount) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  });

  if (!booking) {
    throw ApiError.notFound("Booking not found");
  }

  if (booking.passengerId !== userId && booking.driverId !== userId) {
    throw ApiError.forbidden("You are not authorized to negotiate this booking's contribution");
  }

  if (![BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(booking.status)) {
    throw ApiError.badRequest(
      `Cannot propose contribution on a booking with status ${booking.status}`
    );
  }

  const existingPending = await prisma.contributionProposal.findFirst({
    where: {
      bookingId,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
    },
  });

  if (existingPending) {
    throw ApiError.conflict("A pending contribution proposal already exists for this booking");
  }

  const proposal = await prisma.contributionProposal.create({
    data: {
      bookingId,
      proposedBy: userId,
      amount,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
    },
  });

  const recipientId = userId === booking.passengerId ? booking.driverId : booking.passengerId;
  await notifySafely({
    userId: recipientId,
    type: NOTIFICATION_TYPE.CONTRIBUTION_PROPOSAL,
    title: "New Contribution Proposal",
    body: `A new contribution amount of ₹${amount} was proposed for booking.`,
    metadata: { bookingId, proposalId: proposal.id, amount },
  });

  return proposal;
};

/**
 * Counter-party accepts or rejects a pending contribution proposal.
 */
const respondToProposal = async (bookingId, proposalId, userId, status) => {
  const proposal = await prisma.contributionProposal.findUnique({
    where: { id: proposalId },
    include: { booking: true },
  });

  if (!proposal || proposal.bookingId !== bookingId) {
    throw ApiError.notFound("Contribution proposal not found");
  }

  const { booking } = proposal;
  if (booking.passengerId !== userId && booking.driverId !== userId) {
    throw ApiError.forbidden("You are not authorized to respond to this proposal");
  }

  if (proposal.proposedBy === userId) {
    throw ApiError.forbidden("You cannot accept or reject your own contribution proposal");
  }

  if (proposal.status !== CONTRIBUTION_PROPOSAL_STATUS.PENDING) {
    throw ApiError.badRequest(`Proposal has already been ${proposal.status.toLowerCase()}`);
  }

  if (status === CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED) {
    const [updatedProposal, updatedBooking] = await prisma.$transaction([
      prisma.contributionProposal.update({
        where: { id: proposalId },
        data: { status: CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED },
      }),
      prisma.booking.update({
        where: { id: bookingId },
        data: { agreedContribution: proposal.amount },
      }),
    ]);

    await notifySafely({
      userId: proposal.proposedBy,
      type: NOTIFICATION_TYPE.CONTRIBUTION_ACCEPTED,
      title: "Contribution Proposal Accepted",
      body: `Your proposed contribution of ₹${proposal.amount} was accepted.`,
      metadata: { bookingId, proposalId },
    });

    return { proposal: updatedProposal, booking: updatedBooking };
  }

  if (status === CONTRIBUTION_PROPOSAL_STATUS.REJECTED) {
    const updatedProposal = await prisma.contributionProposal.update({
      where: { id: proposalId },
      data: { status: CONTRIBUTION_PROPOSAL_STATUS.REJECTED },
    });

    await notifySafely({
      userId: proposal.proposedBy,
      type: NOTIFICATION_TYPE.CONTRIBUTION_REJECTED,
      title: "Contribution Proposal Rejected",
      body: `Your proposed contribution of ₹${proposal.amount} was declined.`,
      metadata: { bookingId, proposalId },
    });

    return { proposal: updatedProposal, booking };
  }

  throw ApiError.badRequest(`Invalid proposal status: ${status}`);
};

module.exports = {
  proposeContribution,
  respondToProposal,
};
