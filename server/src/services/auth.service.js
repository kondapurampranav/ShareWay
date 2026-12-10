// server/src/services/auth.service.js
// OWNER: Member 1

const bcrypt = require("bcrypt");
const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { signToken } = require("../utils/jwt");
const { ROLES, MEMBERSHIP_STATUS } = require("../config/constants");

const SALT_ROUNDS = 12;

const sanitizeUser = (user) => {
  if (!user) return null;
  const { passwordHash: _removed, ...safeUser } = user;
  return safeUser;
};

/**
 * Registers a new user, hashes password, optionally attaches community membership, and returns JWT.
 */
const register = async ({ name, email, password, phone, communityId }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    throw ApiError.conflict("An account with this email already exists");
  }

  let membershipData;
  if (communityId) {
    const community = await prisma.community.findUnique({
      where: { id: communityId },
    });
    if (!community || !community.isActive) {
      throw ApiError.notFound("Community not found or inactive");
    }

    const domainMatch =
      community.domain && normalizedEmail.endsWith(community.domain.toLowerCase());

    membershipData = {
      create: {
        communityId,
        status: domainMatch ? MEMBERSHIP_STATUS.APPROVED : MEMBERSHIP_STATUS.PENDING,
        joinedAt: domainMatch ? new Date() : null,
      },
    };
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: phone || null,
      role: ROLES.MEMBER,
      ...(membershipData ? { memberships: membershipData } : {}),
    },
    include: {
      memberships: {
        include: {
          community: { select: { id: true, name: true, domain: true } },
        },
      },
    },
  });

  const token = signToken({ userId: user.id, role: user.role });

  return {
    user: sanitizeUser(user),
    token,
  };
};

/**
 * Authenticates an existing active user and issues a JWT.
 */
const login = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: {
      memberships: {
        include: {
          community: { select: { id: true, name: true, domain: true } },
        },
      },
    },
  });

  if (!user) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  if (!user.isActive) {
    throw ApiError.forbidden("Account is deactivated or suspended");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  const token = signToken({ userId: user.id, role: user.role });

  return {
    user: sanitizeUser(user),
    token,
  };
};

module.exports = {
  register,
  login,
  sanitizeUser,
};
