// tests/integration/platform.integration.test.js
// Integration tests for Community, Recurring Schedules, Contributions, Notifications, Ratings, and Reports.

process.env.JWT_SECRET = "test-jwt-secret-key-for-testing";

const request = require("supertest");
const app = require("../../src/app");
const prisma = require("../../src/config/db");
const { signToken } = require("../../src/utils/jwt");
const { BOOKING_STATUS, CONTRIBUTION_PROPOSAL_STATUS } = require("../../src/config/constants");

jest.mock("../../src/config/db", () => ({
  user: { findUnique: jest.fn() },
  community: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn() },
  membership: { findUnique: jest.fn(), create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
  recurringSchedule: { findMany: jest.fn(), create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
  commute: { createMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  booking: { findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
  contributionProposal: { findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
  notification: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn(), create: jest.fn() },
  rating: { findUnique: jest.fn(), create: jest.fn(), findMany: jest.fn() },
  report: { create: jest.fn(), findMany: jest.fn() },
  $transaction: jest.fn((promises) => Promise.all(promises)),
}));

describe("Remaining Platform APIs (mounted via app.js)", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  const otherUserId = "22222222-2222-4222-8222-222222222222";
  const communityId = "33333333-3333-4333-8333-333333333333";
  const bookingId = "44444444-4444-4444-8444-444444444444";
  const proposalId = "55555555-5555-4555-8555-555555555555";
  const notifId = "66666666-6666-4666-8666-666666666666";
  const scheduleId = "77777777-7777-4777-8777-777777777777";

  let userToken;
  let otherToken;

  beforeAll(() => {
    userToken = signToken({ userId, role: "MEMBER" });
    otherToken = signToken({ userId: otherUserId, role: "MEMBER" });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.user.findUnique.mockImplementation(({ where }) => {
      if (where.id === userId) {
        return Promise.resolve({ id: userId, name: "Rahul", email: "rahul@dsce.edu.in", role: "MEMBER", isActive: true });
      }
      if (where.id === otherUserId) {
        return Promise.resolve({ id: otherUserId, name: "Priya", email: "priya@dsce.edu.in", role: "MEMBER", isActive: true });
      }
      return Promise.resolve(null);
    });
  });

  test("GET /api/notifications & PATCH /api/notifications/:id/read", async () => {
    prisma.notification.findMany.mockResolvedValue([
      { id: notifId, userId, title: "Booking Accepted", isRead: false },
    ]);
    prisma.notification.count.mockResolvedValue(1);

    const listRes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.unreadCount).toBe(1);
    expect(listRes.body.data.notifications).toHaveLength(1);

    prisma.notification.findUnique.mockResolvedValue({ id: notifId, userId, isRead: false });
    prisma.notification.update.mockResolvedValue({ id: notifId, userId, isRead: true });

    const readRes = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(readRes.status).toBe(200);
    expect(readRes.body.data.isRead).toBe(true);
  });

  test("POST /api/ratings & GET /api/ratings/users/:id", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId: userId,
      driverId: otherUserId,
      status: BOOKING_STATUS.COMPLETED,
    });
    prisma.rating.findUnique.mockResolvedValue(null);
    prisma.rating.create.mockResolvedValue({
      id: "rating-1",
      bookingId,
      raterId: userId,
      rateeId: otherUserId,
      score: 5,
    });

    const createRes = await request(app)
      .post("/api/ratings")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ bookingId, score: 5, review: "Great driver" });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.score).toBe(5);

    prisma.rating.findMany.mockResolvedValue([{ id: "rating-1", score: 5 }]);
    const listRes = await request(app)
      .get(`/api/ratings/users/${otherUserId}`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.averageScore).toBe(5);
  });

  test("POST /api/reports & GET /api/reports/mine", async () => {
    prisma.report.create.mockResolvedValue({
      id: "report-1",
      reporterId: userId,
      reportedId: otherUserId,
      reason: "Late cancellation",
      status: "OPEN",
    });

    const submitRes = await request(app)
      .post("/api/reports")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ reportedId: otherUserId, reason: "Late cancellation" });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.status).toBe("OPEN");

    prisma.report.findMany.mockResolvedValue([{ id: "report-1", reason: "Late cancellation" }]);
    const mineRes = await request(app)
      .get("/api/reports/mine")
      .set("Authorization", `Bearer ${userToken}`);

    expect(mineRes.status).toBe(200);
    expect(mineRes.body.data).toHaveLength(1);
  });

  test("POST /api/communities/:id/join auto-approves matching domain", async () => {
    prisma.community.findUnique.mockResolvedValue({
      id: communityId,
      name: "DSCE College",
      domain: "@dsce.edu.in",
      isActive: true,
    });
    prisma.membership.findUnique.mockResolvedValue(null);
    prisma.membership.create.mockResolvedValue({
      id: "mem-1",
      userId,
      communityId,
      status: "APPROVED",
    });

    const res = await request(app)
      .post(`/api/communities/${communityId}/join`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("APPROVED");
  });

  test("POST & PATCH /api/contributions/bookings/:bookingId/proposals", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: bookingId,
      passengerId: userId,
      driverId: otherUserId,
      status: BOOKING_STATUS.PENDING,
      agreedContribution: 100,
    });
    prisma.contributionProposal.findFirst.mockResolvedValue(null);
    prisma.contributionProposal.create.mockResolvedValue({
      id: proposalId,
      bookingId,
      proposedBy: userId,
      amount: 80,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
    });

    const proposeRes = await request(app)
      .post(`/api/contributions/bookings/${bookingId}/proposals`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ amount: 80 });

    expect(proposeRes.status).toBe(201);

    prisma.contributionProposal.findUnique.mockResolvedValue({
      id: proposalId,
      bookingId,
      proposedBy: userId,
      amount: 80,
      status: CONTRIBUTION_PROPOSAL_STATUS.PENDING,
      booking: { id: bookingId, passengerId: userId, driverId: otherUserId },
    });
    prisma.contributionProposal.update.mockReturnValue(
      Promise.resolve({ id: proposalId, status: CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED })
    );
    prisma.booking.update.mockReturnValue(Promise.resolve({ id: bookingId, agreedContribution: 80 }));

    const respondRes = await request(app)
      .patch(`/api/contributions/bookings/${bookingId}/proposals/${proposalId}`)
      .set("Authorization", `Bearer ${otherToken}`)
      .send({ status: CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED });

    expect(respondRes.status).toBe(200);
    expect(respondRes.body.data.booking.agreedContribution).toBe(80);
  });

  test("POST /api/recurring-schedules creates schedule", async () => {
    prisma.recurringSchedule.create.mockResolvedValue({
      id: scheduleId,
      driverId: userId,
      origin: "Jayanagar",
      destination: "DSCE",
      departureTime: "08:30",
      vehicleType: "CAR",
      totalSeats: 3,
      contributionPerSeat: 50,
      daysOfWeek: "[1,2,3,4,5]",
      isActive: true,
    });
    prisma.commute.createMany.mockResolvedValue({ count: 3 });
    prisma.recurringSchedule.findUnique.mockResolvedValue({
      id: scheduleId,
      driverId: userId,
      commutes: [],
    });

    const res = await request(app)
      .post("/api/recurring-schedules")
      .set("Authorization", `Bearer ${userToken}`)
      .send({
        origin: "Jayanagar",
        destination: "DSCE",
        departureTime: "08:30",
        vehicleType: "CAR",
        totalSeats: 3,
        contributionPerSeat: 50,
        daysOfWeek: [1, 2, 3, 4, 5],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(scheduleId);
  });
});
