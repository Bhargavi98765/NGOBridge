const router = require("express").Router();
const auth = require("../controllers/auth.controller");
const { requireAuth } = require("../middleware/auth");

const upload = require("../middleware/uploadNgoImage");

router.post("/register", upload.single("image"), auth.register);
router.post("/login", auth.login);
router.post("/logout", requireAuth(), auth.logout);
router.get("/me", requireAuth(), auth.me);
router.put("/me", requireAuth(), auth.updateMe);

module.exports = router;