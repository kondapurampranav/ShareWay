// server/src/routes/recurringSchedule.routes.js
// OWNER: Member 2

const { Router } = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const {
  createRecurringScheduleValidator,
  recurringIdParamValidator,
  cancelInstanceValidator,
} = require("../validators/recurringSchedule.validators");
const recurringController = require("../controllers/recurringSchedule.controller");

const router = Router();

router.get("/", authenticate, recurringController.list);
router.post(
  "/",
  authenticate,
  createRecurringScheduleValidator,
  validate,
  recurringController.create
);
router.get(
  "/:id",
  authenticate,
  recurringIdParamValidator,
  validate,
  recurringController.getById
);
router.delete(
  "/:id",
  authenticate,
  recurringIdParamValidator,
  validate,
  recurringController.cancelSchedule
);
router.delete(
  "/:id/instances/:date",
  authenticate,
  cancelInstanceValidator,
  validate,
  recurringController.cancelInstance
);

module.exports = router;
