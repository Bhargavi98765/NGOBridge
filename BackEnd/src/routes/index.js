const router = require("express").Router();

router.get("/health", (req, res) => {
  res.json({ success: true, message: "NGOBridge API is healthy ✅" });
});

router.use("/auth", require("./auth.routes"));

module.exports = router;
