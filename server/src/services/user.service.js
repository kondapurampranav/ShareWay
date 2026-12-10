// server/src/services/user.service.js
// OWNER: Member 1

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...SAFE_USER_SELECT,
      memberships: {
        include: {
          community: {
            select: { id: true, name: true, domain: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  return user;
};

const updateProfile = async (userId, updateData) => {
  const data = {};
  if (updateData.name !== undefined) data.name = updateData.name.trim();
  if (updateData.phone !== undefined) data.phone = updateData.phone ? updateData.phone.trim() : null;
  if (updateData.avatarUrl !== undefined) data.avatarUrl = updateData.avatarUrl || null;

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    select: SAFE_USER_SELECT,
  });

  return updated;
};

const getPublicProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      role: true,
      avatarUrl: true,
      isActive: true,
      createdAt: true,
      ratingsReceived: {
        select: {
          id: true,
          score: true,
          review: true,
          createdAt: true,
          rater: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  const ratings = user.ratingsReceived || [];
  const averageRating =
    ratings.length > 0
      ? Number((ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(2))
      : null;

  return {
    ...user,
    ratingCount: ratings.length,
    averageRating,
  };
};

module.exports = {
  getProfile,
  updateProfile,
  getPublicProfile,
};
