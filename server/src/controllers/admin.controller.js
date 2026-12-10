const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const adminService = require("../services/admin.service");

exports.stats = asyncHandler(async (_req, res) => {
  const stats = await adminService.getPlatformStats();
  return ApiResponse.ok(res, stats, "Platform statistics retrieved successfully");
});

exports.listMembers = asyncHandler(async (req, res) => {
  const members = await adminService.listMembers(req.query);
  return ApiResponse.ok(res, members, "Members retrieved successfully");
});

exports.updateMember = asyncHandler(async (req, res) => {
  const member = await adminService.updateMember(req.params.id, req.user.id, req.body);
  return ApiResponse.ok(res, member, "Member updated successfully");
});

exports.listReports = asyncHandler(async (req, res) => {
  const reports = await adminService.listReports(req.query);
  return ApiResponse.ok(res, reports, "Reports retrieved successfully");
});

exports.updateReport = asyncHandler(async (req, res) => {
  const report = await adminService.updateReport(req.params.id, req.body);
  return ApiResponse.ok(res, report, "Report updated successfully");
});

exports.listCommutes = asyncHandler(async (req, res) => {
  const commutes = await adminService.listCommutes(req.query);
  return ApiResponse.ok(res, commutes, "All commutes retrieved successfully");
});
