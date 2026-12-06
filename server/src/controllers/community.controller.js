const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const communityService = require("../services/community.service");

exports.list = asyncHandler(async (_req, res) => {
  const communities = await communityService.listCommunities();
  return ApiResponse.ok(res, communities, "Communities retrieved successfully");
});

exports.create = asyncHandler(async (req, res) => {
  const community = await communityService.createCommunity(req.body);
  return ApiResponse.created(res, community, "Community created successfully");
});

exports.join = asyncHandler(async (req, res) => {
  const membership = await communityService.joinCommunity(req.params.id, req.user.id);
  return ApiResponse.created(res, membership, "Community join request submitted");
});

exports.listMembers = asyncHandler(async (req, res) => {
  const members = await communityService.listMembers(req.params.id, req.query);
  return ApiResponse.ok(res, members, "Community members retrieved successfully");
});

exports.updateMembership = asyncHandler(async (req, res) => {
  const membership = await communityService.updateMembership(
    req.params.membershipId,
    req.body.status
  );
  return ApiResponse.ok(res, membership, `Membership status updated to ${req.body.status}`);
});
