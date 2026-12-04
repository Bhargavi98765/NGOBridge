const ContactMessage = require("../../models/ContactMessage.model");

// POST /api/contact
exports.createMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: "name, email, subject, and message are required"
      });
    }

    const doc = await ContactMessage.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      subject: String(subject).trim(),
      message: String(message).trim(),
      userId: req.auth?.userId || null
    });

    return res.status(201).json({
      success: true,
      message: "Message submitted successfully",
      data: doc
    });
  } catch (err) {
    console.error("createMessage error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to submit message"
    });
  }
};

// GET /api/contact
// admin only
exports.getMessages = async (req, res) => {
  try {
    const docs = await ContactMessage.find()
      .sort({ createdAt: -1 })
      .populate("userId", "name email role")
      .lean();

    return res.json({
      success: true,
      count: docs.length,
      data: docs
    });
  } catch (err) {
    console.error("getMessages error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch contact messages"
    });
  }
};