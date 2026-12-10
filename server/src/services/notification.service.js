// server/src/services/notification.service.js
// OWNER: Member 4

const prisma = require("../config/db");
const ApiError = require("../utils/ApiError");

const createNotification = async ({ userId, type, title, body, metadata = null }) => {
  return prisma.notification.create({
    data: {
      userId,
      type,
      title,
      body,
      metadata,
    },
  });
};

const listNotifications = async (userId, filters = {}) => {
  const where = { userId };
  if (filters.unreadOnly === "true" || filters.unreadOnly === true) {
    where.isRead = false;
  }

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return { notifications, unreadCount };
};

const markAsRead = async (notificationId, userId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw ApiError.notFound("Notification not found");
  }

  if (notification.userId !== userId) {
    throw ApiError.forbidden("You are not authorized to update this notification");
  }

  return prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });
};

const markAllAsRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });

  return { updatedCount: result.count };
};

module.exports = {
  createNotification,
  listNotifications,
  markAsRead,
  markAllAsRead,
};
