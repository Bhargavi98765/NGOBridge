const router = require("express").Router();
const admin = require("../controllers/admin.controller");
const { requireAuth } = require("../middleware/auth");

// seed admin (one-time)
router.post("/seed", admin.seedAdmin);

// reports
router.get("/reports/summary", requireAuth("admin"), admin.reportsSummary);
router.get("/donations/summary", requireAuth("admin"), admin.donationsSummary);

// ngos
router.get("/ngos/pending", requireAuth("admin"), admin.listPendingNgos);
router.post("/verify/:ngoId", requireAuth("admin"), admin.verifyNgo);

// users
router.get("/users", requireAuth("admin"), admin.listUsers);
router.put("/users/:userId", requireAuth("admin"), admin.updateUser);
router.delete("/users/:userId", requireAuth("admin"), admin.deleteUser);

// events
router.get("/events", requireAuth("admin"), admin.listEvents);
router.put("/events/:eventId", requireAuth("admin"), admin.updateEvent);
router.delete("/events/:eventId", requireAuth("admin"), admin.deleteEvent);

module.exports = router;