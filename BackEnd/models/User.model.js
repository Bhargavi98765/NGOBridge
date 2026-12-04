const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["admin", "ngo", "volunteer", "donor"],
      required: true
    },

    status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
      index: true
    },

    phone: {
      type: String,
      default: "",
      trim: true
    },

    city: {
      type: String,
      default: "",
      trim: true
    },

    state: {
      type: String,
      default: "",
      trim: true
    },

    address: {
      type: String,
      default: "",
      trim: true
    },

    skills: {
      type: [String],
      default: []
    },

    availability: {
      type: String,
      default: "",
      trim: true
    },

    ngoName: {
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
    },

    causes: {
      type: [String],
      default: []
    },

    about: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);