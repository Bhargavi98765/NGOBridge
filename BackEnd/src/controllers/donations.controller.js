const mongoose = require("mongoose");
const Donation = require("../../models/Donation.model");
const NGO = require("../../models/NGO.model");
const User = require("../../models/User.model");

function normalizeText(value = "") {
  return String(value || "").trim();
}

function normalizeLower(value = "") {
  return normalizeText(value).toLowerCase();
}

exports.create = async (req, res) => {
  try {
    const { ngoId, amount, paymentMode, note, anonymous } = req.body || {};

    if (!ngoId) {
      return res.status(400).json({
        success: false,
        message: "ngoId is required."
      });
    }

    if (!mongoose.Types.ObjectId.isValid(ngoId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid NGO ID."
      });
    }

    const numericAmount = Number(amount);

    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid donation amount is required."
      });
    }

    const normalizedPaymentMode = normalizeLower(paymentMode || "upi");
    if (!["upi", "card", "netbanking"].includes(normalizedPaymentMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment mode."
      });
    }

    const ngo = await NGO.findById(ngoId).lean();

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found."
      });
    }

    if (!ngo.verified || ngo.verificationStatus !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Donations are allowed only for approved NGOs."
      });
    }

    const donor = await User.findById(req.auth.userId).lean();

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor account not found."
      });
    }

    const isAnonymous = Boolean(anonymous);

    const donation = await Donation.create({
      donorId: donor._id,
      ngoId: ngo._id,
      ngoUserId: ngo.userId || null,
      donorName: isAnonymous ? "Anonymous" : normalizeText(donor.name),
      donorEmail: isAnonymous ? "" : normalizeLower(donor.email),
      amount: numericAmount,
      paymentMode: normalizedPaymentMode,
      note: normalizeText(note),
      anonymous: isAnonymous,
      status: "success",
      date: new Date().toISOString()
    });

    return res.status(201).json({
      success: true,
      message: "Donation recorded successfully.",
      data: donation
    });
  } catch (err) {
    console.error("create donation error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to record donation."
    });
  }
};

exports.myDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ donorId: req.auth.userId })
      .populate("ngoId", "name cause city state verified verificationStatus")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: donations.length,
      data: donations
    });
  } catch (err) {
    console.error("myDonations error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch donation history."
    });
  }
};

exports.ngoDonations = async (req, res) => {
  try {
    console.log("NGO DONATION API HIT");
    console.log("NGO USER ID:", req.auth.userId);
    const donations = await Donation.find({ ngoUserId: req.auth.userId })
      .populate("donorId", "name email role")
      .populate("ngoId", "name cause city state")
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: donations.length,
      data: donations
    });
  } catch (err) {
    console.error("ngoDonations error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch NGO donations."
    });
  }
};