// server/src/services/community.service.js
// OWNER: Member 1

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");
const { MEMBERSHIP_STATUS } = require("../config/constants");

const listCommunities = async () => {
  return prisma.community.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: { memberships: true },
      },
    },
  });
};

const createCommunity = async ({ name, description, domain }) => {
  const existing = await prisma.community.findUnique({
    where: { name: name.trim() },
  });
  if (existing) {
    throw ApiError.conflict("A community with this name already exists");
  }

  return prisma.community.create({
    data: {
      name: name.trim(),
      description: description || null,
      domain: domain ? domain.trim().toLowerCase() : null,
    },
  });
};

const joinCommunity = async (communityId, userId) => {
  const community = await prisma.community.findUnique({
    where: { id: communityId },
  });

  if (!community || !community.isActive) {
    throw ApiError.notFound("Community not found");
  }

  const existing = await prisma.membership.findUnique({
    where: { userId_communityId: { userId, communityId } },
  });

  if (existing) {
    throw ApiError.conflict(`Membership already exists with status ${existing.status}`);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  const domainMatch =
    community.domain &&
    user?.email &&
    user.email.toLowerCase().endsWith(community.domain.toLowerCase());

  return prisma.membership.create({
    data: {
      userId,
      communityId,
      status: domainMatch ? MEMBERSHIP_STATUS.APPROVED : MEMBERSHIP_STATUS.PENDING,
      joinedAt: domainMatch ? new Date() : null,
    },
    include: {
      community: { select: { id: true, name: true, domain: true } },
    },
  });
};

const listMembers = async (communityId, filters = {}) => {
  const community = await prisma.community.findUnique({
    where: { id: communityId },
  });
  if (!community) {
    throw ApiError.notFound("Community not found");
  }

  const where = { communityId };
  if (filters.status) {
    where.status = filters.status;
  }

  return prisma.membership.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
          isActive: true,
        },
      },
    },
  });
};

const updateMembership = async (membershipId, status) => {
  const membership = await prisma.membership.findUnique({
    where: { id: membershipId },
  });
  if (!membership) {
    throw ApiError.notFound("Membership not found");
  }

  return prisma.membership.update({
    where: { id: membershipId },
    data: {
      status,
      joinedAt: status === MEMBERSHIP_STATUS.APPROVED ? new Date() : membership.joinedAt,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      community: { select: { id: true, name: true } },
    },
  });
};

module.exports = {
  listCommunities,
  createCommunity,
  joinCommunity,
  listMembers,
  updateMembership,
};
