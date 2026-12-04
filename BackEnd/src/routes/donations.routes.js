const router = require("express").Router();
const donations = require("../controllers/donations.controller");
const { requireAuth } = require("../middleware/auth");

// Donor donate
router.post("/", requireAuth("donor"), donations.create);

// Donor history
router.get("/mine", requireAuth("donor"), donations.myDonations);

// NGO donations
router.get("/ngo", requireAuth("ngo"), donations.ngoDonations);

module.exports = router;