const User = require("../../models/User.model");
const NGO = require("../../models/NGO.model");
const Event = require("../../models/Event.model");
const Donation = require("../../models/Donation.model");
const Application = require("../../models/Application.model");

function sum(list, pick) {
  return list.reduce((acc, x) => acc + Number(pick(x) || 0), 0);
}

// DONOR
exports.donorDashboard = async (req, res) => {
  try {
    const donations = await Donation.find({ donorId: req.auth.userId })
      .sort({ createdAt: -1 })
      .populate("ngoId", "name cause")
      .lean();

    const totalDonated = sum(donations, d => d.amount);
    const donationCount = donations.length;

    const supportedNgoIds = new Set(donations.map(d => String(d.ngoId?._id || d.ngoId)).filter(Boolean));
    const receipts = donations.filter(d => (d.status || "success") === "success").length;

    const recent = donations.slice(0, 3).map(d => ({
      ngoId: d.ngoId?._id || d.ngoId,
      ngoName: d.ngoId?.name || "NGO",
      amount: d.amount,
      date: d.date,
      status: d.status || "success"
    }));

    const causeCount = {};
    donations.forEach(d => {
      const cause = d.ngoId?.cause;
      if (!cause) return;
      causeCount[cause] = (causeCount[cause] || 0) + 1;
    });
    const topCause = Object.keys(causeCount).sort((a, b) => causeCount[b] - causeCount[a])[0] || null;

    const suggestedNgo = await NGO.findOne({
      verificationStatus: "approved",
      _id: { $nin: Array.from(supportedNgoIds) }
    }).select("name").lean();

    res.json({
      success: true,
      data: {
        kpis: {
          totalDonated,
          donationCount,
          supportedNgos: supportedNgoIds.size,
          receipts
        },
        topCause,
        suggestedNgo: suggestedNgo ? { id: suggestedNgo._id, name: suggestedNgo.name } : null,
        recentDonations: recent
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// NGO
exports.ngoDashboard = async (req, res) => {
  try {
    const ngo = await NGO.findOne({ userId: req.auth.userId }).lean();

    const events = await Event.find({ ngoUserId: req.auth.userId }).sort({ createdAt: -1 }).lean();
    const activeEvents = events.filter(e => (e.status || "open") !== "draft").length;

    const eventIds = events.map(e => e._id);
    const volunteerCount = await Application.countDocuments({ eventId: { $in: eventIds } });

    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();

    const donations = await Donation.find({ ngoUserId: req.auth.userId }).lean();
    const donationsThisMonth = sum(
      donations.filter(d => {
        const dt = new Date(d.date);
        return dt.getMonth() === month && dt.getFullYear() === year;
      }),
      d => d.amount
    );

    const list = events.slice(0, 5).map(e => ({
      id: e._id,
      title: e.title,
      date: e.date || "",
      slots: e.slots || "",
      status: e.status || "open"
    }));

    res.json({
      success: true,
      data: {
        verificationStatus: ngo?.verificationStatus || "pending",
        kpis: {
          activeEvents,
          volunteers: volunteerCount,
          donationsThisMonth
        },
        events: list
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ADMIN
exports.adminDashboard = async (req, res) => {
  try {
    const [totalUsers, pendingNgos, activeEvents] = await Promise.all([
      User.countDocuments(),
      NGO.find({ verificationStatus: "pending" }).sort({ createdAt: -1 }).limit(5).lean(),
      Event.countDocuments({ status: { $ne: "draft" } })
    ]);

    const queue = pendingNgos.map(n => ({
      ngo: n.name,
      city: n.city || "",
      submitted: n.createdAt,
      status: n.verificationStatus || "pending",
      id: n._id
    }));

    res.json({
      success: true,
      data: {
        kpis: {
          pendingNgos: queue.length,
          activeEvents,
          totalUsers,
          flags: 0
        },
        queue
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// VOLUNTEER
exports.volunteerDashboard = async (req, res) => {
  try {
    const apps = await Application.find({ volunteerUserId: req.auth.userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const appliedCount = apps.length;

    const eventIds = apps.map(a => a.eventId);
    const events = await Event.find({ _id: { $in: eventIds } }).lean();

    const ngoUserIds = events.map(e => e.ngoUserId);
    const ngos = await NGO.find({ userId: { $in: ngoUserIds } }).lean();

    const eventMap = new Map(events.map(e => [String(e._id), e]));
    const ngoMap = new Map(ngos.map(n => [String(n.userId), n]));

    const upcoming = apps
      .map(a => {
        const e = eventMap.get(String(a.eventId));
        if (!e) return null;
        const ngo = ngoMap.get(String(e.ngoUserId));
        return {
          eventId: e._id,
          title: e.title,
          date: e.date || "",
          ngoName: ngo ? ngo.name : "NGO",
          status: a.status || "pending"
        };
      })
      .filter(Boolean)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        kpis: { appliedCount },
        upcoming
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
