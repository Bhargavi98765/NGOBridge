const Event = require("../../models/Event.model");
const NGO = require("../../models/NGO.model");

async function attachNgo(events) {
  const ngoUsers = [...new Set(events.map((e) => String(e.ngoUserId)).filter(Boolean))];

  if (!ngoUsers.length) return events;

  const ngos = await NGO.find({ userId: { $in: ngoUsers } }).lean();
  const map = new Map(ngos.map((n) => [String(n.userId), n]));

  return events.map((e) => {
    const ngo = map.get(String(e.ngoUserId));
    return {
      ...e,
      ngoName: ngo ? ngo.name : String(e.ngoUserId),
      ngoId: ngo ? String(ngo._id) : null
    };
  });
}

function normalizeText(value = "") {
  return String(value || "").trim();
}

function normalizeLower(value = "") {
  return normalizeText(value).toLowerCase();
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map((x) => String(x).trim()).filter(Boolean);
  }

  if (typeof tags === "string" && tags.trim()) {
    return tags
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }

  return [];
}

// GET /api/events (public)
exports.list = async (req, res) => {
  try {
    const { q, cause, state, city, mode, status } = req.query;

    const filter = {};
    const wantedStatus = normalizeLower(status || "open");

    if (wantedStatus) filter.status = wantedStatus;
    if (cause) filter.cause = normalizeLower(cause);
    if (state) filter.state = normalizeText(state);
    if (mode) filter.mode = normalizeLower(mode);
    if (city) filter.city = new RegExp(String(city), "i");

    let query = Event.find(filter);

    if (q && String(q).trim()) {
      query = query.find({ $text: { $search: String(q) } });
    }

    const events = await query.sort({ date: 1, time: 1 }).lean();
    const out = await attachNgo(events);

    res.json({
      success: true,
      count: out.length,
      data: out
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// GET /api/events/:id (public)
exports.getById = async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id).lean();

    if (!ev) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    const [withNgo] = await attachNgo([ev]);

    res.json({
      success: true,
      data: withNgo
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// GET /api/events/mine (NGO)
exports.mine = async (req, res) => {
  try {
    const events = await Event.find({ ngoUserId: req.auth.userId })
      .sort({ createdAt: -1 })
      .lean();

    const out = await attachNgo(events);

    res.json({
      success: true,
      count: out.length,
      data: out
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// POST /api/events (NGO)
exports.create = async (req, res) => {
  try {
    const {
      title,
      date,
      time,
      city,
      state,
      cause,
      mode,
      slots,
      tags,
      description,
      status,
      registrationType
    } = req.body || {};

    if (!normalizeText(title)) {
      return res.status(400).json({
        success: false,
        message: "title required"
      });
    }

    if (!normalizeText(date)) {
      return res.status(400).json({
        success: false,
        message: "date required"
      });
    }

    const ev = await Event.create({
      ngoUserId: req.auth.userId,
      title: normalizeText(title),
      description: normalizeText(description),
      imageUrl: req.file ? `/uploads/events/${req.file.filename}` : "",
      date: normalizeText(date),
      time: normalizeText(time),
      city: normalizeText(city),
      state: normalizeText(state),
      cause: normalizeLower(cause),
      mode: normalizeLower(mode || "offline"),
      slots: Number(slots || 0),
      tags: normalizeTags(tags),
      status: normalizeLower(status || "open"),
      registrationType: normalizeLower(registrationType || "quick")
    });

    const [withNgo] = await attachNgo([ev.toObject()]);

    res.json({
      success: true,
      message: "Event created",
      data: withNgo
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// PUT /api/events/:id (NGO)
exports.update = async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);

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

    const patch = req.body || {};

    if (patch.title !== undefined) ev.title = normalizeText(patch.title);
    if (patch.description !== undefined) ev.description = normalizeText(patch.description);
    if (patch.date !== undefined) ev.date = normalizeText(patch.date);
    if (patch.time !== undefined) ev.time = normalizeText(patch.time);
    if (patch.city !== undefined) ev.city = normalizeText(patch.city);
    if (patch.state !== undefined) ev.state = normalizeText(patch.state);
    if (patch.cause !== undefined) ev.cause = normalizeLower(patch.cause);
    if (patch.mode !== undefined) ev.mode = normalizeLower(patch.mode);
    if (patch.slots !== undefined) ev.slots = Number(patch.slots || 0);
    if (patch.tags !== undefined) ev.tags = normalizeTags(patch.tags);
    if (patch.status !== undefined) ev.status = normalizeLower(patch.status);
    if (patch.registrationType !== undefined) {
      ev.registrationType = normalizeLower(patch.registrationType);
    }

    if (req.file) {
      ev.imageUrl = `/uploads/events/${req.file.filename}`;
    } else if (patch.imageUrl !== undefined) {
      ev.imageUrl = normalizeText(patch.imageUrl);
    }

    await ev.save();

    const [withNgo] = await attachNgo([ev.toObject()]);

    res.json({
      success: true,
      message: "Event updated",
      data: withNgo
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};

// DELETE /api/events/:id (NGO)
exports.remove = async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);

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

    await Event.deleteOne({ _id: ev._id });

    res.json({
      success: true,
      message: "Event deleted"
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};