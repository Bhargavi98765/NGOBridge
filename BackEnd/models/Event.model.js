const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    ngoUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: "",
      trim: true
    },

    imageUrl: {
      type: String,
      default: ""
    },

    date: {
      type: String,
      required: true,
      index: true
    },

    time: {
      type: String,
      default: ""
    },

    city: {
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

    cause: {
      type: String,
      default: "",
      trim: true,
      index: true
    },

    mode: {
      type: String,
      enum: ["online", "offline"],
      default: "offline",
      index: true
    },

    slots: {
      type: Number,
      default: 0
    },

    tags: {
      type: [String],
      default: []
    },

    status: {
      type: String,
      enum: ["open", "draft", "closed"],
      default: "open",
      index: true
    },

    registrationType: {
      type: String,
      enum: ["quick", "detailed"],
      default: "quick"
    },

    adminStatus: {
      type: String,
      enum: ["open", "closed", "flagged"],
      default: "open",
      index: true
    },

    adminNote: {
      type: String,
      default: "",
      trim: true
    },

    isFlagged: {
      type: Boolean,
      default: false,
      index: true
    }
  },
  { timestamps: true }
);

eventSchema.index({
  title: "text",
  description: "text",
  tags: "text",
  city: "text",
  state: "text",
  cause: "text"
});

module.exports = mongoose.model("Event", eventSchema);