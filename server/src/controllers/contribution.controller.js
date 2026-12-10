const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const contributionService = require("../services/contribution.service");

exports.propose = asyncHandler(async (req, res) => {
    const proposal = await contributionService.proposeContribution(
        req.params.bookingId,
        req.user.id,
        req.body.amount
    );
    return ApiResponse.created(res, proposal, "Contribution proposal submitted successfully");
});

exports.respond = asyncHandler(async (req, res) => {
    const result = await contributionService.respondToProposal(
        req.params.bookingId,
        req.params.id,
        req.user.id,
        req.body.status
    );
    return ApiResponse.ok(
        res,
        result,
        `Contribution proposal ${req.body.status.toLowerCase()} successfully`
    );
});
