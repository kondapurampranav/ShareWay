const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const authService = require("../services/auth.service");
const userService = require("../services/user.service");

exports.register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  return ApiResponse.created(res, result, "Account registered successfully");
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  return ApiResponse.ok(res, result, "Logged in successfully");
});

exports.logout = asyncHandler(async (_req, res) => {
  return ApiResponse.ok(res, null, "Logged out successfully");
});

exports.me = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  return ApiResponse.ok(res, user, "Authenticated user retrieved successfully");
});
