// server/src/validators/report.validators.js
// OWNER: Member 4

const { body } = require("express-validator");

exports.reportValidator = [
  body("reportedId")
    .notEmpty()
    .withMessage("reportedId is required")
    .isUUID()
    .withMessage("reportedId must be a valid UUID"),
  body("reason")
    .trim()
    .notEmpty()
    .withMessage("Reason is required")
    .isLength({ max: 255 })
    .withMessage("Reason must be at most 255 characters"),
  body("description").optional({ nullable: true }).isString().trim(),
];
