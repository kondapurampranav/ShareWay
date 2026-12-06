// server/src/validators/contribution.validators.js
// OWNER: Member 3

const { body, param } = require("express-validator");
const { CONTRIBUTION_PROPOSAL_STATUS } = require("../config/constants");

exports.contributionValidator = [
  param("bookingId").isUUID().withMessage("Invalid booking ID format"),
  body("amount")
    .notEmpty()
    .withMessage("Proposed amount is required")
    .isFloat({ min: 0 })
    .withMessage("Proposed amount must be a non-negative number")
    .toFloat(),
];

exports.respondProposalValidator = [
  param("bookingId").isUUID().withMessage("Invalid booking ID format"),
  param("id").isUUID().withMessage("Invalid proposal ID format"),
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn([CONTRIBUTION_PROPOSAL_STATUS.ACCEPTED, CONTRIBUTION_PROPOSAL_STATUS.REJECTED])
    .withMessage("Status must be ACCEPTED or REJECTED"),
];
