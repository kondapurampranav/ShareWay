const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const notificationService = require("../services/notification.service");

exports.list = asyncHandler(async (req, res) => {
  const data = await notificationService.listNotifications(req.user.id, req.query);
  return ApiResponse.ok(res, data, "Notifications retrieved successfully");
});

exports.markRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user.id);
  return ApiResponse.ok(res, notification, "Notification marked as read");
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user.id);
  return ApiResponse.ok(res, result, "All notifications marked as read");
});
