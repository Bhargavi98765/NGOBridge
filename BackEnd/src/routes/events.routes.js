// BackEnd/src/routes/events.routes.js
const router = require("express").Router();
const events = require("../controllers/events.controller");
const { requireAuth } = require("../middleware/auth");
const upload = require("../middleware/uploadEventImage");

// NGO - my events
router.get("/mine", requireAuth("ngo"), events.mine);

// Public - list + detail
router.get("/", events.list);
router.get("/:id", events.getById);

// NGO create/manage
router.post("/", requireAuth("ngo"), upload.single("image"), events.create);
router.put("/:id", requireAuth("ngo"), upload.single("image"), events.update);
router.delete("/:id", requireAuth("ngo"), events.remove);

module.exports = router;