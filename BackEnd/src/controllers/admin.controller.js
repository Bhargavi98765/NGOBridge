const bcrypt = require("bcryptjs");
const User = require("../../models/User.model");
const NGO = require("../../models/NGO.model");

let EventModel = null;
let ContactMessageModel = null;
let DonationModel = null;

try {
  EventModel = require("../../models/Event.model");
} catch (err) {
  EventModel = null;
}

try {
  ContactMessageModel = require("../../models/ContactMessage.model");
} catch (err) {
  ContactMessageModel = null;
}

try {
  DonationModel = require("../../models/Donation.model");
} catch (err) {
  DonationModel = null;
}

function normalizeText(value = "") {
  return String(value || "").trim();
}

exports.seedAdmin = async (req, res) => {
  try {
    const { secret, name, email, password } = req.body || {};
    const configuredSecret = process.env.ADMIN_SEED_SECRET;

    if (!configuredSecret) {
      return res.status(500).json({
        success: false,
        message: "ADMIN_SEED_SECRET is not configured on the server"
      });
    }

    if (!secret || secret !== configuredSecret) {
      return res.status(403).json({
        success: false,
        message: "Invalid seed secret"
      });
    }

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "name, email, password required"
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Admin password must be at least 8 characters"
      });
    }

    const normalizedEmail = normalizeText(email).toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail }).lean();

    if (exists) {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      });
    }

    const hashed = await bcrypt.hash(password, 10);

    const adminUser = await User.create({
      role: "admin",
      status: "active",
      name: normalizeText(name),
      email: normalizedEmail,
      password: hashed
    });

    res.json({
      success: true,
      message: "Admin seeded",
      data: {
        id: adminUser._id,
        email: adminUser.email
      }
    });
  } catch (err) {
    console.error("seedAdmin error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.listPendingNgos = async (req, res) => {
  try {
    const q = normalizeText(req.query.q).toLowerCase();

    let ngos = await NGO.find({ verificationStatus: "pending" })
      .populate("userId", "name email phone city address registrationNumber documentsLink status")
      .sort({ createdAt: -1 })
      .lean();

    if (q) {
      ngos = ngos.filter((ngo) => {
        const user = ngo.userId || {};
        const hay = [
          ngo.name,
          ngo.city,
          ngo.state,
          ngo.address,
          user.email,
          user.registrationNumber
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return hay.includes(q);
      });
    }

    const data = ngos.map((ngo) => {
      const user = ngo.userId || {};
      return {
        _id: ngo._id,
        name: ngo.name || "",
        city: ngo.city || "",
        state: ngo.state || "",
        address: ngo.address || "",
        contact: ngo.contact || user.phone || "",
        email: user.email || "",
        docs: ngo.documentsLink || user.documentsLink || "",
        regNo: ngo.registrationNumber || user.registrationNumber || "",
        verificationStatus: ngo.verificationStatus,
        submittedAt: ngo.createdAt
      };
    });

    res.json({
      success: true,
      count: data.length,
      data
    });
  } catch (err) {
    console.error("listPendingNgos error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.verifyNgo = async (req, res) => {
  try {
    const { status } = req.body || {};
    const nextStatus = normalizeText(status).toLowerCase();

    if (!["approved", "rejected"].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: "status must be approved or rejected"
      });
    }

    const ngo = await NGO.findById(req.params.ngoId);

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    ngo.verificationStatus = nextStatus;
    ngo.verified = nextStatus === "approved";
    ngo.verifiedAt = new Date();

    await ngo.save();

    res.json({
      success: true,
      message: `NGO ${nextStatus}`,
      data: ngo
    });
  } catch (err) {
    console.error("verifyNgo error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.listUsers = async (req, res) => {
  try {
    const q = normalizeText(req.query.q).toLowerCase();
    const role = normalizeText(req.query.role);
    const status = normalizeText(req.query.status);

    const filter = {};
    if (role) filter.role = role;
    if (status) filter.status = status;

    let users = await User.find(filter).sort({ createdAt: -1 }).lean();

    if (q) {
      users = users.filter((user) => {
        const hay = [user.name, user.email, user.phone, user.city]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return hay.includes(q);
      });
    }

    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (err) {
    console.error("listUsers error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, role, status } = req.body || {};
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    if (name !== undefined) {
      const cleanName = normalizeText(name);
      if (!cleanName) {
        return res.status(400).json({
          success: false,
          message: "Name required"
        });
      }
      user.name = cleanName;
    }

    if (role !== undefined) {
      if (!["admin", "ngo", "volunteer", "donor"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role"
        });
      }
      user.role = role;
    }

    if (status !== undefined) {
      if (!["active", "blocked"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status"
        });
      }
      user.status = status;
    }

    await user.save();

    res.json({
      success: true,
      message: "User updated successfully",
      data: user
    });
  } catch (err) {
    console.error("updateUser error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (String(req.auth.userId) === String(req.params.userId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account."
      });
    }

    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    await User.findByIdAndDelete(req.params.userId);

    if (user.role === "ngo") {
      await NGO.deleteMany({ userId: user._id }).catch(() => {});
    }

    res.json({
      success: true,
      message: "User deleted successfully"
    });
  } catch (err) {
    console.error("deleteUser error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.listEvents = async (req, res) => {
  try {
    if (!EventModel) {
      return res.status(500).json({
        success: false,
        message: "Event model not found"
      });
    }

    const q = normalizeText(req.query.q).toLowerCase();
    const status = normalizeText(req.query.status).toLowerCase();
    const mode = normalizeText(req.query.mode).toLowerCase();

    let events = await EventModel.find().sort({ createdAt: -1 }).lean();

    events = events.map((event) => {
      const resolvedStatus = String(
        event.adminStatus ||
          event.status ||
          (event.isFlagged ? "flagged" : "open")
      ).toLowerCase();

      const resolvedMode = String(
        event.mode ||
          event.eventMode ||
          (String(event.location || "").toLowerCase().includes("online")
            ? "online"
            : "offline")
      ).toLowerCase();

      return {
        ...event,
        resolvedStatus,
        resolvedMode
      };
    });

    if (status) {
      events = events.filter((event) => event.resolvedStatus === status);
    }

    if (mode) {
      events = events.filter((event) => event.resolvedMode === mode);
    }

    if (q) {
      events = events.filter((event) => {
        const hay = [
          event.title,
          event.name,
          event.ngoName,
          event.city,
          event.location,
          event.description
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return hay.includes(q);
      });
    }

    const data = events.map((event) => ({
      _id: event._id,
      title: event.title || event.name || "Untitled Event",
      ngo: event.ngoName || event.organizerName || "NGO",
      city: event.city || event.location || "Unknown",
      mode: event.resolvedMode,
      status: event.resolvedStatus,
      date: event.date || event.eventDate || event.createdAt,
      description: event.description || "",
      location: event.location || "",
      createdAt: event.createdAt
    }));

    res.json({
      success: true,
      count: data.length,
      data
    });
  } catch (err) {
    console.error("listEvents error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    if (!EventModel) {
      return res.status(500).json({
        success: false,
        message: "Event model not found"
      });
    }

    const { status, note } = req.body || {};
    const nextStatus = normalizeText(status).toLowerCase();

    if (!["open", "closed", "flagged"].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: "status must be open, closed, or flagged"
      });
    }

    const event = await EventModel.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    event.adminStatus = nextStatus;
    event.adminNote = note ? normalizeText(note) : "";
    event.isFlagged = nextStatus === "flagged";

    await event.save();

    res.json({
      success: true,
      message: "Event updated successfully",
      data: event
    });
  } catch (err) {
    console.error("updateEvent error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    if (!EventModel) {
      return res.status(500).json({
        success: false,
        message: "Event model not found"
      });
    }

    const event = await EventModel.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    await EventModel.findByIdAndDelete(req.params.eventId);

    res.json({
      success: true,
      message: "Event deleted successfully"
    });
  } catch (err) {
    console.error("deleteEvent error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.donationsSummary = async (req, res) => {
  try {
    if (!DonationModel) {
      return res.json({
        success: true,
        data: {
          totalAmount: 0,
          totalCount: 0,
          recent: [],
          topNgos: []
        }
      });
    }

    const donations = await DonationModel.find()
      .populate("ngoId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const totalAmount = donations.reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const totalCount = donations.length;

    const topMap = new Map();

    for (const d of donations) {
      const ngoId = String(d.ngoId?._id || d.ngoId || "");
      const ngoName = d.ngoId?.name || "Unknown NGO";

      if (!ngoId) continue;

      if (!topMap.has(ngoId)) {
        topMap.set(ngoId, {
          ngoId,
          ngoName,
          totalAmount: 0,
          donationCount: 0
        });
      }

      const row = topMap.get(ngoId);
      row.totalAmount += Number(d.amount || 0);
      row.donationCount += 1;
    }

    const topNgos = Array.from(topMap.values())
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 5);

    const recent = donations.slice(0, 5).map((d) => ({
      _id: d._id,
      amount: Number(d.amount || 0),
      donorName: d.anonymous ? "Anonymous" : d.donorName || d.donorEmail || "Donor",
      ngoName: d.ngoId?.name || "Unknown NGO",
      createdAt: d.createdAt
    }));

    res.json({
      success: true,
      data: {
        totalAmount,
        totalCount,
        recent,
        topNgos
      }
    });
  } catch (err) {
    console.error("donationsSummary error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

exports.reportsSummary = async (req, res) => {
  try {
    const verifiedNGOs = await NGO.countDocuments({
      verified: true,
      verificationStatus: "approved"
    });

    const pendingNGOs = await NGO.countDocuments({
      verificationStatus: "pending"
    });

    const totalUsers = await User.countDocuments();
    const blockedUsers = await User.countDocuments({ status: "blocked" });

    let activeEvents = 0;
    if (EventModel) {
      try {
        activeEvents = await EventModel.countDocuments();
      } catch (err) {
        activeEvents = 0;
      }
    }

    let contactFlags = 0;
    if (ContactMessageModel) {
      try {
        contactFlags = await ContactMessageModel.countDocuments({ status: "new" });
      } catch (err) {
        contactFlags = 0;
      }
    }

    let totalDonations = 0;
    let donationCount = 0;

    if (DonationModel) {
      try {
        const donations = await DonationModel.find().select("amount").lean();
        donationCount = donations.length;
        totalDonations = donations.reduce((sum, d) => sum + Number(d.amount || 0), 0);
      } catch (err) {
        totalDonations = 0;
        donationCount = 0;
      }
    }

    const insights = [
      pendingNGOs > 0
        ? `⏳ ${pendingNGOs} NGO verification request(s) are pending.`
        : "✅ Verification queue is clear.",
      blockedUsers > 0
        ? `⚠️ ${blockedUsers} user account(s) are currently blocked.`
        : "✅ No blocked user accounts right now.",
      activeEvents > 0
        ? `📅 ${activeEvents} event(s) exist across the platform.`
        : "📅 No events have been created yet.",
      donationCount > 0
        ? `💰 ${donationCount} donation(s) worth ₹${totalDonations.toLocaleString("en-IN")} recorded so far.`
        : "💰 No donations recorded yet."
    ];

    res.json({
      success: true,
      data: {
        verifiedNGOs,
        activeEvents,
        users: totalUsers,
        flags: pendingNGOs + contactFlags,
        pendingNGOs,
        blockedUsers,
        totalDonations,
        donationCount,
        insights
      }
    });
  } catch (err) {
    console.error("reportsSummary error:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};