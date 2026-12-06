// tests/integration/auth.integration.test.js
// OWNER: Member 1

process.env.JWT_SECRET = "test-jwt-secret-key-for-testing";

const express = require("express");
const request = require("supertest");
const bcrypt = require("bcrypt");
const authRoutes = require("../../src/routes/auth.routes");
const userRoutes = require("../../src/routes/user.routes");
const errorHandler = require("../../src/middleware/errorHandler");
const prisma = require("../../src/config/db");
const { signToken } = require("../../src/utils/jwt");

const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use(errorHandler);

jest.mock("../../src/config/db", () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  community: {
    findUnique: jest.fn(),
  },
}));

describe("Auth & User API", () => {
  const userId = "c3b2e1a0-4f5a-4b6c-8d7e-9f0a1b2c3d4e";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("POST /api/auth/register — creates user", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: userId,
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: "MEMBER",
      isActive: true,
      memberships: [],
    }));

    const res = await request(app).post("/api/auth/register").send({
      name: "Priya Sharma",
      email: "priya@dsce.edu.in",
      password: "password123",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe("priya@dsce.edu.in");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test("POST /api/auth/login — returns token", async () => {
    const passwordHash = await bcrypt.hash("password123", 10);
    prisma.user.findUnique.mockResolvedValue({
      id: userId,
      name: "Priya Sharma",
      email: "priya@dsce.edu.in",
      passwordHash,
      role: "MEMBER",
      isActive: true,
      memberships: [],
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "priya@dsce.edu.in",
      password: "password123",
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
  });

  test("GET /api/users/me — returns user when authenticated", async () => {
    const token = signToken({ userId, role: "MEMBER" });
    prisma.user.findUnique
      .mockResolvedValueOnce({
        id: userId,
        email: "priya@dsce.edu.in",
        role: "MEMBER",
        isActive: true,
      })
      .mockResolvedValueOnce({
        id: userId,
        name: "Priya Sharma",
        email: "priya@dsce.edu.in",
        role: "MEMBER",
        isActive: true,
        memberships: [],
      });

    const res = await request(app)
      .get("/api/users/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(userId);
  });

  test("GET /api/users/me — 401 without token", async () => {
    const res = await request(app).get("/api/users/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
