// server/src/validators/admin.validators.js
// OWNER: Member 4

const { body, param } = require("express-validator");
const { ROLES, REPORT_STATUS } = require("../config/constants");

exports.updateMemberValidator = [
  param("id").isUUID().withMessage("Invalid member ID format"),
  body("isActive").optional().isBoolean().withMessage("isActive must be a boolean"),
  body("role")
    .optional()
    .isIn([ROLES.MEMBER, ROLES.COMMUNITY_ADMIN, ROLES.PLATFORM_ADMIN])
    .withMessage("Invalid role"),
  body().custom((val) => {
    if (val.isActive === undefined && val.role === undefined) {
      throw new Error("At least one of isActive or role must be provided");
    }
    return true;
  }),
];

exports.updateReportValidator = [
  param("id").isUUID().withMessage("Invalid report ID format"),
  body("status")
    .optional()
    .isIn([
      REPORT_STATUS.OPEN,
      REPORT_STATUS.UNDER_REVIEW,
      REPORT_STATUS.RESOLVED,
      REPORT_STATUS.DISMISSED,
    ])
    .withMessage("Invalid report status"),
  body("adminNotes").optional({ nullable: true }).isString().trim(),
];
