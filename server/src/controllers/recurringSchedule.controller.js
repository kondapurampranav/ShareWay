const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const recurringService = require("../services/recurringSchedule.service");

exports.list = asyncHandler(async (req, res) => {
  const schedules = await recurringService.listSchedules(req.user.id);
  return ApiResponse.ok(res, schedules, "Recurring schedules retrieved successfully");
});

exports.create = asyncHandler(async (req, res) => {
  const schedule = await recurringService.createSchedule(req.user.id, req.body);
  return ApiResponse.created(res, schedule, "Recurring schedule created successfully");
});

exports.getById = asyncHandler(async (req, res) => {
  const schedule = await recurringService.getScheduleById(req.params.id, req.user.id);
  return ApiResponse.ok(res, schedule, "Recurring schedule retrieved successfully");
});

exports.cancelSchedule = asyncHandler(async (req, res) => {
  const schedule = await recurringService.cancelSchedule(req.params.id, req.user.id);
  return ApiResponse.ok(res, schedule, "Recurring schedule cancelled successfully");
});

exports.cancelInstance = asyncHandler(async (req, res) => {
  const commute = await recurringService.cancelInstance(
    req.params.id,
    req.user.id,
    req.params.date
  );
  return ApiResponse.ok(res, commute, "Scheduled commute instance cancelled successfully");
});
