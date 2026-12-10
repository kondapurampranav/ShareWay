// tests/unit/auth.service.test.js
// OWNER: Member 1

process.env.JWT_SECRET = "test-jwt-secret-key-for-testing";

const bcrypt = require("bcrypt");
const authService = require("../../src/services/auth.service");
const prisma = require("../../src/config/db");

jest.mock("../../src/config/db", () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  community: {
    findUnique: jest.fn(),
  },
}));

describe("auth.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("registers user and hashes password", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: "user-1",
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: data.role,
      isActive: true,
      memberships: [],
    }));

    const result = await authService.register({
      name: "Priya Sharma",
      email: "Priya@DSCE.edu.in",
      password: "password123",
    });

    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "priya@dsce.edu.in",
        }),
      })
    );
    const savedHash = prisma.user.create.mock.calls[0][0].data.passwordHash;
    expect(savedHash).not.toBe("password123");
    expect(await bcrypt.compare("password123", savedHash)).toBe(true);
    expect(result.user.passwordHash).toBeUndefined();
    expect(result.token).toBeDefined();
  });

  test("login returns JWT on valid credentials", async () => {
    const passwordHash = await bcrypt.hash("secret123", 10);
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Rahul",
      email: "rahul@dsce.edu.in",
      passwordHash,
      role: "MEMBER",
      isActive: true,
      memberships: [],
    });

    const result = await authService.login({
      email: "rahul@dsce.edu.in",
      password: "secret123",
    });

    expect(result.token).toBeDefined();
    expect(result.user.email).toBe("rahul@dsce.edu.in");
    expect(result.user.passwordHash).toBeUndefined();
  });

  test("login rejects invalid password", async () => {
    const passwordHash = await bcrypt.hash("secret123", 10);
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "rahul@dsce.edu.in",
      passwordHash,
      role: "MEMBER",
      isActive: true,
    });

    await expect(
      authService.login({ email: "rahul@dsce.edu.in", password: "wrong-password" })
    ).rejects.toMatchObject({
      statusCode: 401,
      message: "Invalid email or password",
    });
  });

  test("login rejects inactive account", async () => {
    const passwordHash = await bcrypt.hash("secret123", 10);
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "rahul@dsce.edu.in",
      passwordHash,
      role: "MEMBER",
      isActive: false,
    });

    await expect(
      authService.login({ email: "rahul@dsce.edu.in", password: "secret123" })
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "Account is deactivated or suspended",
    });
  });
});
