const router = require("express").Router();
const videos = require("../controllers/videos.controller");
const { requireAuth } = require("../middleware/auth");

// public
router.get("/", videos.getVideos);

// ngo/admin create
router.post("/", requireAuth(), videos.createVideo);

module.exports = router;