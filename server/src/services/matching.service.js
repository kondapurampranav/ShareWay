// server/src/services/matching.service.js
// OWNER: Member 2
// Matches passenger ride requests / search criteria with available community commutes.

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { COMMUTE_STATUS, MEMBERSHIP_STATUS } = require("../config/constants");

/**
 * Finds available SCHEDULED commutes matching origin, destination, time window,
 * seat availability, and shared approved community membership.
 */
const findMatchingCommutes = async ({
  userId,
  origin,
  destination,
  desiredDeparture,
  minSeats = 1,
  windowHours = 2,
  maxContribution,
}) => {
  const targetTime = desiredDeparture ? new Date(desiredDeparture) : new Date();
  const windowMs = windowHours * 60 * 60 * 1000;
  const minTime = new Date(Math.max(Date.now(), targetTime.getTime() - windowMs));
  const maxTime = new Date(targetTime.getTime() + windowMs);

  const where = {
    status: COMMUTE_STATUS.SCHEDULED,
    availableSeats: { gte: Number(minSeats) || 1 },
    departureTime: desiredDeparture
      ? { gte: minTime, lte: maxTime }
      : { gt: new Date() },
  };

  if (userId) {
    where.driverId = { not: userId };
  }

  if (origin && origin.trim()) {
    where.origin = { contains: origin.trim() };
  }

  if (destination && destination.trim()) {
    where.destination = { contains: destination.trim() };
  }

  if (maxContribution !== undefined && maxContribution !== null) {
    where.contributionPerSeat = { lte: Number(maxContribution) };
  }

  if (userId && typeof prisma.membership?.findMany === "function") {
    const memberships = await prisma.membership.findMany({
      where: { userId, status: MEMBERSHIP_STATUS.APPROVED },
      select: { communityId: true },
    });

    const communityIds = memberships.map((m) => m.communityId);
    if (communityIds.length > 0) {
      where.driver = {
        memberships: {
          some: {
            communityId: { in: communityIds },
            status: MEMBERSHIP_STATUS.APPROVED,
          },
        },
      };
    }
  }

  const matches = await prisma.commute.findMany({
    where,
    orderBy: { departureTime: "asc" },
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

  return matches;
};

/**
 * Finds matching commutes for a specific RideRequest record.
 */
const findMatchesForRideRequest = async (rideRequestId, options = {}) => {
  const rideRequest = await prisma.rideRequest.findUnique({
    where: { id: rideRequestId },
  });

  if (!rideRequest) {
    throw ApiError.notFound("Ride request not found");
  }

  const matches = await findMatchingCommutes({
    userId: rideRequest.passengerId,
    origin: rideRequest.origin,
    destination: rideRequest.destination,
    desiredDeparture: rideRequest.desiredDeparture,
    maxContribution: rideRequest.maxContribution,
    windowHours: options.windowHours || 2,
  });

  return { rideRequest, matches };
};

module.exports = {
  findMatchingCommutes,
  findMatchesForRideRequest,
};
