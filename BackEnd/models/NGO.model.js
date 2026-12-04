const mongoose = require("mongoose");

const ngoSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    cause: {
      type: String,
      default: "",
      trim: true,
      index: true
    },

    state: {
      type: String,
      default: "",
      trim: true,
      index: true
    },

    city: {
      type: String,
      default: "",
      trim: true,
      index: true
    },

    verified: {
      type: Boolean,
      default: false,
      index: true
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true
    },

    verifiedAt: {
      type: Date,
      default: null
    },

    rating: {
      type: Number,
      default: 4.0
    },

    events: {
      type: Number,
      default: 0
    },

    tags: {
      type: [String],
      default: []
    },

    about: {
      type: String,
      default: "",
      trim: true
    },

    imageUrl: {
      type: String,
      default: ""
    },

    contact: {
      type: String,
      default: "",
      trim: true
    },

    address: {
      type: String,
      default: "",
      trim: true
    },

    registrationNumber: {
      type: String,
      default: "",
      trim: true
    },

    documentsLink: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

ngoSchema.index({
  name: "text",
  city: "text",
  state: "text",
  cause: "text",
  tags: "text",
  about: "text"
});

module.exports = mongoose.model("NGO", ngoSchema);