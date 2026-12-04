const router = require("express").Router();
const contact = require("../controllers/contact.controller");
const { requireAuth } = require("../middleware/auth");

// public / logged-in users can submit
router.post("/", contact.createMessage);

// admin can review all
router.get("/", requireAuth("admin"), contact.getMessages);

module.exports = router;