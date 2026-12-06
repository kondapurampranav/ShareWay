// server/src/validators/rating.validators.js
// OWNER: Member 4

const { body, param } = require("express-validator");

exports.ratingValidator = [
  body("bookingId")
    .notEmpty()
    .withMessage("bookingId is required")
    .isUUID()
    .withMessage("bookingId must be a valid UUID"),
  body("score")
    .notEmpty()
    .withMessage("Score is required")
    .isInt({ min: 1, max: 5 })
    .withMessage("Score must be an integer between 1 and 5")
    .toInt(),
  body("review").optional({ nullable: true }).isString().trim(),
];

exports.ratingUserIdValidator = [
  param("id").isUUID().withMessage("Invalid user ID format"),
];
