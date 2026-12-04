const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      required: true,
      index: true
    },

    donorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },

    comment: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000
    },

    isVisible: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

reviewSchema.index({ ngoId: 1, donorUserId: 1 }, { unique: true });

module.exports = mongoose.model("Review", reviewSchema);