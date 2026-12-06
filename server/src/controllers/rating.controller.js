const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ratingService = require("../services/rating.service");

exports.create = asyncHandler(async (req, res) => {
  const rating = await ratingService.createRating(req.user.id, req.body);
  return ApiResponse.created(res, rating, "Rating submitted successfully");
});

exports.getUserRatings = asyncHandler(async (req, res) => {
  const result = await ratingService.getUserRatings(req.params.id);
  return ApiResponse.ok(res, result, "User ratings retrieved successfully");
});
