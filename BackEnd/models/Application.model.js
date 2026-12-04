const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    ngoUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    volunteerUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    note: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

applicationSchema.index({ eventId: 1, volunteerUserId: 1 }, { unique: true });

module.exports = mongoose.model("Application", applicationSchema);
