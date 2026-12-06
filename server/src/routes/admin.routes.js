// server/src/routes/admin.routes.js
// OWNER: Member 4

const { Router } = require("express");
const authenticate = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const validate = require("../middleware/validate");
const { ROLES } = require("../config/constants");
const { updateMemberValidator, updateReportValidator } = require("../validators/admin.validators");
const adminController = require("../controllers/admin.controller");

const isAdmin = [authenticate, authorize(ROLES.COMMUNITY_ADMIN, ROLES.PLATFORM_ADMIN)];

const router = Router();

router.get("/stats", isAdmin, adminController.stats);
router.get("/members", isAdmin, adminController.listMembers);
router.patch("/members/:id", isAdmin, updateMemberValidator, validate, adminController.updateMember);
router.get("/reports", isAdmin, adminController.listReports);
router.patch("/reports/:id", isAdmin, updateReportValidator, validate, adminController.updateReport);
router.get("/commutes", isAdmin, adminController.listCommutes);

module.exports = router;
