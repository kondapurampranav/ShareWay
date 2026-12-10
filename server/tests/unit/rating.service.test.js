// tests/unit/rating.service.test.js
// OWNER: Member 4

const ratingService = require("../../src/services/rating.service");
const prisma = require("../../src/config/db");
const { BOOKING_STATUS } = require("../../src/config/constants");

jest.mock("../../src/config/db", () => ({
  booking: {
    findUnique: jest.fn(),
  },
  rating: {
    findUnique: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
}));

describe("rating.service", () => {
  const bookingId = "booking-uuid-1";
  const passengerId = "passenger-uuid-1";
  const driverId = "driver-uuid-1";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("allows rating after COMPLETED booking", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId,
      driverId,
      status: BOOKING_STATUS.COMPLETED,
    });
    prisma.rating.findUnique.mockResolvedValue(null);
    prisma.rating.create.mockResolvedValue({
      id: "rating-1",
      bookingId,
      raterId: passengerId,
      rateeId: driverId,
      score: 5,
      review: "Smooth ride!",
    });

    const rating = await ratingService.createRating(passengerId, {
      bookingId,
      score: 5,
      review: "Smooth ride!",
    });

    expect(rating.rateeId).toBe(driverId);
    expect(rating.score).toBe(5);
  });

  test("prevents duplicate rating for same booking+rater", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId,
      driverId,
      status: BOOKING_STATUS.COMPLETED,
    });
    prisma.rating.findUnique.mockResolvedValue({ id: "existing-rating" });

    await expect(
      ratingService.createRating(passengerId, { bookingId, score: 4 })
    ).rejects.toMatchObject({
      statusCode: 409,
      message: "You have already rated this booking",
    });
  });

  test("cannot rate an incomplete booking", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId,
      driverId,
      status: BOOKING_STATUS.ACCEPTED,
    });

    await expect(
      ratingService.createRating(passengerId, { bookingId, score: 5 })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: "Cannot rate an incomplete booking",
    });
  });
});
