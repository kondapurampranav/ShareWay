// server/src/routes/user.routes.js
// OWNER: Member 1

const { Router } = require("express");
const { body, param } = require("express-validator");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const userController = require("../controllers/user.controller");

const router = Router();

const updateMeValidator = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("phone").optional({ nullable: true }).isString().trim(),
  body("avatarUrl").optional({ nullable: true }).isString().trim(),
];

const userIdValidator = [param("id").isUUID().withMessage("Invalid user ID format")];

router.get("/me", authenticate, userController.getMe);
router.put("/me", authenticate, updateMeValidator, validate, userController.updateMe);
router.get("/:id", authenticate, userIdValidator, validate, userController.getById);

module.exports = router;
