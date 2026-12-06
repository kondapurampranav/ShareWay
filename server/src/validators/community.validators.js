// server/src/validators/community.validators.js
// OWNER: Member 1

const { body, param } = require("express-validator");
const { MEMBERSHIP_STATUS } = require("../config/constants");

exports.createCommunityValidator = [
  body("name").trim().notEmpty().withMessage("Community name is required"),
  body("description").optional({ nullable: true }).isString().trim(),
  body("domain").optional({ nullable: true }).isString().trim(),
];

exports.communityIdParamValidator = [
  param("id").isUUID().withMessage("Invalid community ID format"),
];

exports.updateMembershipValidator = [
  param("membershipId").isUUID().withMessage("Invalid membership ID format"),
  body("status")
    .notEmpty()
    .withMessage("Status is required")
    .isIn([
      MEMBERSHIP_STATUS.APPROVED,
      MEMBERSHIP_STATUS.REJECTED,
      MEMBERSHIP_STATUS.SUSPENDED,
      MEMBERSHIP_STATUS.PENDING,
    ])
    .withMessage("Invalid membership status"),
];
