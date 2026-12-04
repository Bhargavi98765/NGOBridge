// BackEnd/src/routes/applications.routes.js
const router = require("express").Router();
const applications = require("../controllers/applications.controller");
const { requireAuth } = require("../middleware/auth");

// Volunteer
router.post("/", requireAuth("volunteer"), applications.applyToEvent);
router.get("/me", requireAuth("volunteer"), applications.listMyApplications);

// NGO
router.get("/ngo", requireAuth("ngo"), applications.listApplicantsForNGO);

// compatibility route if any old page still passes an id in the path
router.get("/ngo/:ngoId", requireAuth("ngo"), applications.listApplicantsForNGO);

router.get("/ngo/event/:eventId", requireAuth("ngo"), applications.listApplicantsForEvent);
router.put("/:id/status", requireAuth("ngo"), applications.updateStatus);

module.exports = router;