// server/src/services/rating.service.js
// OWNER: Member 4

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { BOOKING_STATUS } = require("../config/constants");

/**
 * Allows a booking participant to rate the other participant once a booking is COMPLETED.
 */
const createRating = async (raterId, { bookingId, score, review }) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
  });

  if (!booking) {
    throw ApiError.notFound("Booking not found");
  }

  if (booking.passengerId !== raterId && booking.driverId !== raterId) {
    throw ApiError.forbidden("You are not a participant of this booking");
  }

  if (booking.status !== BOOKING_STATUS.COMPLETED) {
    throw ApiError.badRequest("Cannot rate an incomplete booking");
  }

  const rateeId = raterId === booking.passengerId ? booking.driverId : booking.passengerId;

  const existingRating = await prisma.rating.findUnique({
    where: {
      bookingId_raterId: { bookingId, raterId },
    },
  });

  if (existingRating) {
    throw ApiError.conflict("You have already rated this booking");
  }

  return prisma.rating.create({
    data: {
      bookingId,
      raterId,
      rateeId,
      score,
      review: review || null,
    },
    include: {
      rater: { select: { id: true, name: true, avatarUrl: true } },
      ratee: { select: { id: true, name: true, avatarUrl: true } },
    },
  });
};

/**
 * Retrieves ratings received by a user along with average score.
 */
const getUserRatings = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, avatarUrl: true },
  });

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  const ratings = await prisma.rating.findMany({
    where: { rateeId: userId },
    orderBy: { createdAt: "desc" },
    include: {
      rater: { select: { id: true, name: true, avatarUrl: true } },
    },
  });

  const totalRatings = ratings.length;
  const averageScore =
    totalRatings > 0
      ? Number((ratings.reduce((sum, r) => sum + r.score, 0) / totalRatings).toFixed(2))
      : null;

  return {
    user,
    totalRatings,
    averageScore,
    ratings,
  };
};

module.exports = {
  createRating,
  getUserRatings,
};
