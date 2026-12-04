// BackEnd/src/routes/volunteer.routes.js
const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const applications = require("../controllers/applications.controller");

// Backward-compatible alias:
// old pages may still post to /api/volunteers/apply
// internally this now uses the real application system.
router.post("/apply", requireAuth("volunteer"), applications.applyToEvent);

module.exports = router;