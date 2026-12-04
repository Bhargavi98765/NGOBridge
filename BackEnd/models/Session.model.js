const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true, index: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["admin", "ngo", "volunteer", "donor"],
      required: true,
      index: true,
    },
    createdAt: { type: Date, default: Date.now, index: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

// TTL index: MongoDB auto-deletes expired sessions
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Session", sessionSchema);
