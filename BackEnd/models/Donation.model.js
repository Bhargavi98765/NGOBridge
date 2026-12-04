const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      required: true,
      index: true
    },

    ngoUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },

    donorName: {
      type: String,
      default: "",
      trim: true
    },

    donorEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true
    },

    amount: {
      type: Number,
      required: true,
      min: 1
    },

    paymentMode: {
      type: String,
      enum: ["upi", "card", "netbanking"],
      default: "upi"
    },

    note: {
      type: String,
      default: "",
      trim: true
    },

    anonymous: {
      type: Boolean,
      default: false
    },

    status: {
      type: String,
      enum: ["success", "failed", "pending"],
      default: "success"
    },

    date: {
      type: String,
      default: () => new Date().toISOString(),
      index: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donation", donationSchema);