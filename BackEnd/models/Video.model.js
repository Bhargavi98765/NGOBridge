const mongoose = require("mongoose");

const videoSchema = new mongoose.Schema(
  {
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

    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NGO",
      default: null,
      index: true
    },

    ngoName: {
      type: String,
      default: "",
      trim: true
    },

    tags: {
      type: [String],
      default: []
    },

    videoUrl: {
      type: String,
      default: "",
      trim: true
    },

    thumb: {
      type: String,
      default: "🎬",
      trim: true
    },

    views: {
      type: Number,
      default: 0
    },

    likes: {
      type: Number,
      default: 0
    },

    isPublished: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

videoSchema.index({
  title: "text",
  description: "text",
  ngoName: "text",
  tags: "text"
});

module.exports = mongoose.model("Video", videoSchema);