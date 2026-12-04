const Session = require("../../models/Session.model");

function getToken(req) {
  const h = req.headers.authorization || "";
  if (h.startsWith("Bearer ")) return h.slice(7).trim();
  return "";
}

function requireAuth(role) {
  return async (req, res, next) => {
    try {
      const token = getToken(req);

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Missing authentication token"
        });
      }

      const session = await Session.findOne({ token }).lean();

      if (!session) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired session"
        });
      }

      // Expiry safety check
      if (session.expiresAt && new Date(session.expiresAt).getTime() < Date.now()) {
        await Session.deleteOne({ token }).catch(() => {});
        return res.status(401).json({
          success: false,
          message: "Session expired. Please login again."
        });
      }

      // Role check (STRICT)
      if (role && session.role !== role) {
        return res.status(403).json({
          success: false,
          message: "Access denied: insufficient permissions"
        });
      }

      req.auth = {
        token: session.token,
        userId: String(session.userId),
        role: session.role
      };

      next();
    } catch (err) {
      console.error("Auth middleware error:", err);
      return res.status(500).json({
        success: false,
        message: "Authentication failed"
      });
    }
  };
}

module.exports = { requireAuth };