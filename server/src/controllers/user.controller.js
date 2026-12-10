const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const userService = require("../services/user.service");

exports.getMe = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  return ApiResponse.ok(res, user, "Profile retrieved successfully");
});

exports.updateMe = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  return ApiResponse.ok(res, user, "Profile updated successfully");
});

exports.getById = asyncHandler(async (req, res) => {
  const user = await userService.getPublicProfile(req.params.id);
  return ApiResponse.ok(res, user, "User profile retrieved successfully");
});
