const { Router } = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const {
  createRideRequestValidator,
  rideRequestIdParamValidator,
} = require("../validators/rideRequest.validators");
const { createRideOfferValidator } = require("../validators/rideOffer.validators");
const rideRequestController = require("../controllers/rideRequest.controller");
const rideOfferController = require("../controllers/rideOffer.controller");

const router = Router();

router.use(authenticate);

router.get("/discover", rideRequestController.discover);
router.get("/", rideRequestController.list);
router.post("/", createRideRequestValidator, validate, rideRequestController.create);
router.get("/:id", rideRequestIdParamValidator, validate, rideRequestController.getById);
router.delete("/:id", rideRequestIdParamValidator, validate, rideRequestController.cancel);
router.get("/:id/matches", rideRequestIdParamValidator, validate, rideRequestController.getMatches);

// Offers on ride requests
router.get("/:requestId/offers", rideOfferController.listByRequest);
router.post("/:requestId/offers", createRideOfferValidator, validate, rideOfferController.create);

module.exports = router;
