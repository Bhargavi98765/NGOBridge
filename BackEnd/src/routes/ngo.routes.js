const router = require("express").Router();
const ngo = require("../controllers/ngo.controller");
const { requireAuth } = require("../middleware/auth");
const uploadNgoImage = require("../middleware/uploadNgoImage");

// NGO self-profile
router.get("/me", requireAuth("ngo"), ngo.getMine);
router.put(
  "/me",
  requireAuth("ngo"),
  uploadNgoImage.single("image"),
  ngo.updateMine
);

// Public
router.get("/", ngo.getAll);
router.get("/:idOrSlug", ngo.getById);

// Create NGO
router.post("/", requireAuth(), ngo.create);

// Upload NGO image
router.post(
  "/upload-image",
  requireAuth(),
  uploadNgoImage.single("image"),
  ngo.uploadImage
);

module.exports = router;