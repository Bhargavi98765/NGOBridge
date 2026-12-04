const Session = require("../models/Session.model");

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    const token = authHeader.replace("Bearer ", "").trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided"
      });
    }

    const session = await Session.findOne({ token });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Invalid token"
      });
    }

    if (new Date() > session.expiresAt) {
      return res.status(401).json({
        success: false,
        message: "Session expired"
      });
    }

    req.auth = {
      userId: session.userId,
      role: session.role
    };

    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    res.status(401).json({
      success: false,
      message: "Authentication failed"
    });
  }
};