// server/src/routes/notification.routes.js
// OWNER: Member 4

const { Router } = require("express");
const { param } = require("express-validator");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const notificationController = require("../controllers/notification.controller");

const router = Router();

const notificationIdValidator = [
  param("id").isUUID().withMessage("Invalid notification ID format"),
];

router.get("/", authenticate, notificationController.list);
router.patch("/read-all", authenticate, notificationController.markAllRead);
router.patch(
  "/:id/read",
  authenticate,
  notificationIdValidator,
  validate,
  notificationController.markRead
);

module.exports = router;
