const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const reportService = require("../services/report.service");

exports.submit = asyncHandler(async (req, res) => {
  const report = await reportService.submitReport(req.user.id, req.body);
  return ApiResponse.created(res, report, "Report submitted successfully");
});

exports.myReports = asyncHandler(async (req, res) => {
  const reports = await reportService.getMyReports(req.user.id);
  return ApiResponse.ok(res, reports, "Reports retrieved successfully");
});
