// server/src/routes/community.routes.js
// OWNER: Member 1

const { Router } = require("express");
const authenticate = require("../middleware/authenticate");
const { authorize } = require("../middleware/authorize");
const validate = require("../middleware/validate");
const { ROLES } = require("../config/constants");
const {
  createCommunityValidator,
  communityIdParamValidator,
  updateMembershipValidator,
} = require("../validators/community.validators");
const communityController = require("../controllers/community.controller");

const router = Router();

// Public: allows unauthenticated users to view community list during registration
router.get("/", communityController.list);
router.post(
  "/",
  authenticate,
  authorize(ROLES.COMMUNITY_ADMIN, ROLES.PLATFORM_ADMIN),
  createCommunityValidator,
  validate,
  communityController.create
);
router.post(
  "/:id/join",
  authenticate,
  communityIdParamValidator,
  validate,
  communityController.join
);
router.get(
  "/:id/members",
  authenticate,
  communityIdParamValidator,
  validate,
  communityController.listMembers
);
router.patch(
  "/memberships/:membershipId",
  authenticate,
  authorize(ROLES.COMMUNITY_ADMIN, ROLES.PLATFORM_ADMIN),
  updateMembershipValidator,
  validate,
  communityController.updateMembership
);

module.exports = router;
