const router = require("express").Router();
const dashboard = require("../controllers/dashboard.controller");
const { requireAuth } = require("../middleware/auth");

// Role dashboards (protected)
router.get("/donor", requireAuth("donor"), dashboard.donorDashboard);
router.get("/ngo", requireAuth("ngo"), dashboard.ngoDashboard);
router.get("/admin", requireAuth("admin"), dashboard.adminDashboard);
router.get("/volunteer", requireAuth("volunteer"), dashboard.volunteerDashboard);

module.exports = router;
