// tests/integration/admin.integration.test.js
// OWNER: Member 4

process.env.JWT_SECRET = "test-jwt-secret-key-for-testing";

const express = require("express");
const request = require("supertest");
const adminRoutes = require("../../src/routes/admin.routes");
const errorHandler = require("../../src/middleware/errorHandler");
const prisma = require("../../src/config/db");
const { signToken } = require("../../src/utils/jwt");

const app = express();
app.use(express.json());
app.use("/api/admin", adminRoutes);
app.use(errorHandler);

jest.mock("../../src/config/db", () => ({
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  community: {
    count: jest.fn(),
  },
  commute: {
    count: jest.fn(),
    findMany: jest.fn(),
  },
  booking: {
    count: jest.fn(),
  },
  report: {
    count: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
  },
}));

describe("Admin API", () => {
  const adminId = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
  const memberId = "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e";
  let adminToken;
  let memberToken;

  beforeAll(() => {
    adminToken = signToken({ userId: adminId, role: "COMMUNITY_ADMIN" });
    memberToken = signToken({ userId: memberId, role: "MEMBER" });
  });

  beforeEach(() => {
    jest.clearAllMocks();

    prisma.user.findUnique.mockImplementation(({ where }) => {
      if (where.id === adminId) {
        return Promise.resolve({
          id: adminId,
          email: "admin@dsce.edu.in",
          role: "COMMUNITY_ADMIN",
          isActive: true,
        });
      }
      if (where.id === memberId) {
        return Promise.resolve({
          id: memberId,
          email: "member@dsce.edu.in",
          role: "MEMBER",
          isActive: true,
        });
      }
      return Promise.resolve(null);
    });
  });

  test("GET /api/admin/members — non-admin receives 403 Forbidden", async () => {
    const res = await request(app)
      .get("/api/admin/members")
      .set("Authorization", `Bearer ${memberToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test("GET /api/admin/members — admin can list members", async () => {
    prisma.user.findMany.mockResolvedValue([
      { id: memberId, name: "Priya", email: "member@dsce.edu.in", isActive: true },
    ]);

    const res = await request(app)
      .get("/api/admin/members")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });

  test("PATCH /api/admin/members/:id — admin can suspend account", async () => {
    prisma.user.update.mockResolvedValue({
      id: memberId,
      name: "Priya",
      email: "member@dsce.edu.in",
      isActive: false,
    });

    const res = await request(app)
      .patch(`/api/admin/members/${memberId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isActive).toBe(false);
  });

  test("GET /api/admin/reports — admin can list reports", async () => {
    prisma.report.findMany.mockResolvedValue([
      { id: "rep-1", reason: "No-show", status: "OPEN" },
    ]);

    const res = await request(app)
      .get("/api/admin/reports")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
  });

  test("GET /api/admin/stats — returns platform statistics", async () => {
    prisma.user.count.mockResolvedValue(10);
    prisma.community.count.mockResolvedValue(2);
    prisma.commute.count.mockResolvedValue(5);
    prisma.booking.count.mockResolvedValue(8);
    prisma.report.count.mockResolvedValue(1);

    const res = await request(app)
      .get("/api/admin/stats")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalUsers).toBe(10);
    expect(res.body.data.openReports).toBe(1);
  });
});
