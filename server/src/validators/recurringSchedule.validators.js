// server/src/validators/recurringSchedule.validators.js
// OWNER: Member 2

const { body, param } = require("express-validator");
const { VEHICLE_TYPE } = require("../config/constants");

exports.createRecurringScheduleValidator = [
  body("origin").trim().notEmpty().withMessage("Origin is required"),
  body("destination").trim().notEmpty().withMessage("Destination is required"),
  body("departureTime")
    .trim()
    .notEmpty()
    .withMessage("Departure time is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Departure time must be in HH:MM 24-hour format"),
  body("vehicleType")
    .notEmpty()
    .withMessage("Vehicle type is required")
    .isIn([VEHICLE_TYPE.BIKE, VEHICLE_TYPE.CAR])
    .withMessage("Vehicle type must be BIKE or CAR"),
  body("totalSeats")
    .notEmpty()
    .withMessage("Total seats is required")
    .isInt({ min: 1, max: 10 })
    .withMessage("Total seats must be between 1 and 10")
    .toInt(),
  body("contributionPerSeat")
    .notEmpty()
    .withMessage("Contribution per seat is required")
    .isFloat({ min: 0 })
    .withMessage("Contribution per seat must be non-negative")
    .toFloat(),
  body("daysOfWeek")
    .notEmpty()
    .withMessage("daysOfWeek is required")
    .custom((val) => {
      const parsed = Array.isArray(val) ? val : JSON.parse(val);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("daysOfWeek must be a non-empty array");
      }
      const valid = parsed.every((d) => Number.isInteger(d) && d >= 0 && d <= 7);
      if (!valid) {
        throw new Error("daysOfWeek items must be integers between 0 and 7");
      }
      return true;
    }),
  body("notes").optional({ nullable: true }).isString().trim(),
];

exports.recurringIdParamValidator = [
  param("id").isUUID().withMessage("Invalid recurring schedule ID format"),
];

exports.cancelInstanceValidator = [
  param("id").isUUID().withMessage("Invalid recurring schedule ID format"),
  param("date")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("Date must be in YYYY-MM-DD format"),
];
