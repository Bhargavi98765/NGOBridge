const Application = require("../../models/Application.model");
const Event = require("../../models/Event.model");
const User = require("../../models/User.model");

function safeUserPublic(u) {
  if (!u) return null;
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role
  };
}

/* ================= Volunteer applies ================= */
exports.applyToEvent = async (req, res) => {
  try {
    const { eventId, note } = req.body || {};

    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: "eventId required"
      });
    }

    const ev = await Event.findById(eventId).lean();

    if (!ev) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    if ((ev.status || "open").toLowerCase() !== "open") {
      return res.status(400).json({
        success: false,
        message: "Event is not open for registration"
      });
    }

    try {
      const app = await Application.create({
        eventId: ev._id,
        ngoUserId: ev.ngoUserId,
        volunteerUserId: req.auth.userId,
        status: "pending",
        note: (note || "").toString().trim()
      });

      return res.json({
        success: true,
        message: "Registered successfully",
        data: app
      });
    } catch (e) {
      if (String(e.code) === "11000") {
        const existing = await Application.findOne({
          eventId: ev._id,
          volunteerUserId: req.auth.userId
        }).lean();

        return res.status(409).json({
          success: false,
          message: "You already registered for this event",
          data: existing
        });
      }

      throw e;
    }
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

/* ================= Volunteer: my applications ================= */
exports.listMyApplications = async (req, res) => {
  try {
    const apps = await Application.find({ volunteerUserId: req.auth.userId })
      .sort({ createdAt: -1 })
      .lean();

    const eventIds = apps.map((a) => a.eventId);
    const ngoUserIds = apps.map((a) => a.ngoUserId);

    const events = await Event.find({ _id: { $in: eventIds } }).lean();
    const users = await User.find({ _id: { $in: ngoUserIds } }).lean();

    const eventMap = new Map(events.map((e) => [String(e._id), e]));
    const userMap = new Map(users.map((u) => [String(u._id), u]));

    const out = apps.map((a) => {
      const ev = eventMap.get(String(a.eventId));
      const ngoUser = userMap.get(String(a.ngoUserId));

      return {
        ...a,
        event: ev
          ? {
              id: ev._id,
              title: ev.title,
              date: ev.date,
              time: ev.time || "",
              city: ev.city,
              state: ev.state,
              cause: ev.cause,
              mode: ev.mode,
              status: ev.status
            }
          : null,
        ngo: safeUserPublic(ngoUser)
      };
    });

    return res.json({
      success: true,
      count: out.length,
      data: out
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

/* ================= NGO: list applicants for one event ================= */
exports.listApplicantsForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const ev = await Event.findById(eventId).lean();

    if (!ev) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    if (String(ev.ngoUserId) !== String(req.auth.userId)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden"
      });
    }

    const apps = await Application.find({ eventId: ev._id })
      .sort({ createdAt: -1 })
      .lean();

    const volIds = apps.map((a) => a.volunteerUserId);

    const volunteers = await User.find({ _id: { $in: volIds } }).lean();
    const volMap = new Map(volunteers.map((v) => [String(v._id), v]));

    const out = apps.map((a) => {
      const vol = volMap.get(String(a.volunteerUserId));
      return {
        ...a,
        volunteer: safeUserPublic(vol)
      };
    });

    return res.json({
      success: true,
      event: {
        id: ev._id,
        title: ev.title,
        date: ev.date,
        city: ev.city,
        state: ev.state
      },
      count: out.length,
      data: out
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

/* ================= NGO: approve/reject ================= */
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const next = (status || "").toLowerCase();

    if (!["approved", "rejected", "pending"].includes(next)) {
      return res.status(400).json({
        success: false,
        message: "status must be approved/rejected/pending"
      });
    }

    const app = await Application.findById(id);

    if (!app) {
      return res.status(404).json({
        success: false,
        message: "Application not found"
      });
    }

    if (String(app.ngoUserId) !== String(req.auth.userId)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden"
      });
    }

    app.status = next;
    await app.save();

    return res.json({
      success: true,
      message: "Status updated",
      data: app
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

/* ================= NGO: list all applicants across NGO ================= */
exports.listApplicantsForNGO = async (req, res) => {
  try {
    const ngoId = req.auth.userId;

    const apps = await Application.find({ ngoUserId: ngoId })
      .sort({ createdAt: -1 })
      .lean();

    const eventIds = apps.map((a) => a.eventId);
    const volIds = apps.map((a) => a.volunteerUserId);

    const events = await Event.find({ _id: { $in: eventIds } }).lean();
    const volunteers = await User.find({ _id: { $in: volIds } }).lean();

    const eventMap = new Map(events.map((e) => [String(e._id), e]));
    const volMap = new Map(volunteers.map((v) => [String(v._id), v]));

    const out = apps.map((a) => {
      return {
        ...a,
        event: eventMap.get(String(a.eventId)) || null,
        volunteer: safeUserPublic(volMap.get(String(a.volunteerUserId)))
      };
    });

    return res.json({
      success: true,
      count: out.length,
      data: out
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};