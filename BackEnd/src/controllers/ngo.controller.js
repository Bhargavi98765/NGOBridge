const mongoose = require("mongoose");
const NGO = require("../../models/NGO.model");
const User = require("../../models/User.model");

async function seedStaticIfEmpty() {
  const count = await NGO.countDocuments();
  if (count > 0) return;

  const seeded = [
    {
      name: "Seva Education Foundation",
      cause: "education",
      state: "maharashtra",
      city: "Pune",
      verified: true,
      verificationStatus: "approved",
      rating: 4.8,
      events: 3,
      tags: ["education", "scholarships", "mentorship"],
      about: "Supporting government schools with mentorship, AI literacy workshops, and scholarships.",
      contact: "contact@sevaedu.org",
      address: "Pune, Maharashtra"
    },
    {
      name: "Arogya Health Mission",
      cause: "healthcare",
      state: "maharashtra",
      city: "Mumbai",
      verified: true,
      verificationStatus: "approved",
      rating: 4.7,
      events: 4,
      tags: ["health", "screening", "awareness"],
      about: "Community health camps, screenings, and awareness programs in underserved areas.",
      contact: "hello@arogyahealth.org",
      address: "Mumbai, Maharashtra"
    },
    {
      name: "Green Bharat Collective",
      cause: "environment",
      state: "tamil_nadu",
      city: "Chennai",
      verified: true,
      verificationStatus: "approved",
      rating: 4.6,
      events: 5,
      tags: ["cleanup", "recycling", "sustainability"],
      about: "Smart waste segregation drives, cleanups, and sustainability education programs.",
      contact: "team@greenbharat.org",
      address: "Chennai, Tamil Nadu"
    },
    {
      name: "Disaster Relief Preparedness Network",
      cause: "disaster_relief",
      state: "karnataka",
      city: "Bengaluru",
      verified: true,
      verificationStatus: "approved",
      rating: 4.5,
      events: 2,
      tags: ["training", "preparedness", "relief"],
      about: "Disaster preparedness training, first-response drills, and relief coordination support.",
      contact: "ops@drpn.org",
      address: "Bengaluru, Karnataka"
    },
    {
      name: "Paws & Care Rescue",
      cause: "animal_welfare",
      state: "delhi",
      city: "New Delhi",
      verified: true,
      verificationStatus: "approved",
      rating: 4.4,
      events: 3,
      tags: ["rescue", "adoption", "care"],
      about: "Animal rescue, treatment, vaccination drives, and adoption awareness programs.",
      contact: "support@pawscare.org",
      address: "New Delhi"
    },
    {
      name: "HopeHands Community Support",
      cause: "education",
      state: "tamil_nadu",
      city: "Coimbatore",
      verified: false,
      verificationStatus: "pending",
      rating: 4.2,
      events: 1,
      tags: ["community", "youth", "skills"],
      about: "Youth skill-building and community support initiatives, currently under verification.",
      contact: "info@hopehands.org",
      address: "Coimbatore, Tamil Nadu"
    }
  ];

  await NGO.insertMany(seeded);
}

function normalizeText(value = "") {
  return String(value || "").trim();
}

function normalizeLower(value = "") {
  return normalizeText(value).toLowerCase();
}

function normalizeArray(value) {
  if (Array.isArray(value)) {
    return value.map((x) => String(x).trim()).filter(Boolean);
  }

  return String(value || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isApprovedNgo(ngo) {
  return ngo && ngo.verified === true && ngo.verificationStatus === "approved";
}

function serializeNgo(ngo) {
  return {
    ...ngo,
    slug: slugify(ngo.name)
  };
}

// GET /api/ngos?cause=&state=&q=&includePending=
exports.getAll = async (req, res) => {
  try {
    await seedStaticIfEmpty();

    const { cause, state, q, includePending } = req.query;
    const filter = {};

    if (cause) {
      filter.cause = normalizeText(cause);
    }

    if (state) {
      filter.state = normalizeText(state);
    }

    if (String(includePending) !== "true") {
      filter.verificationStatus = "approved";
      filter.verified = true;
    }

    let ngos = await NGO.find(filter).sort({ createdAt: -1 }).lean();

    if (q && normalizeText(q)) {
      const needle = normalizeText(q).toLowerCase();

      ngos = ngos.filter((ngo) => {
        return [
          ngo.name,
          ngo.city,
          ngo.state,
          ngo.cause,
          ngo.about,
          ngo.address,
          ngo.contact,
          ...(Array.isArray(ngo.tags) ? ngo.tags : [])
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle));
      });
    }

    res.json({
      success: true,
      count: ngos.length,
      data: ngos.map(serializeNgo)
    });
  } catch (err) {
    console.error("getAll NGOs error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch NGOs."
    });
  }
};

// GET /api/ngos/:idOrSlug
exports.getById = async (req, res) => {
  try {
    await seedStaticIfEmpty();

    const { idOrSlug } = req.params;
    const { includePending } = req.query;

    if (!idOrSlug || !String(idOrSlug).trim()) {
      return res.status(400).json({
        success: false,
        message: "NGO ID or slug is required."
      });
    }

    let ngo = null;

    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      ngo = await NGO.findById(idOrSlug).lean();
    }

    if (!ngo) {
      const allNgos = await NGO.find({}).lean();
      const wantedSlug = slugify(idOrSlug);
      ngo = allNgos.find((item) => slugify(item.name) === wantedSlug) || null;
    }

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found."
      });
    }

    if (String(includePending) !== "true" && !isApprovedNgo(ngo)) {
      return res.status(404).json({
        success: false,
        message: "NGO not found."
      });
    }

    res.json({
      success: true,
      data: serializeNgo(ngo)
    });
  } catch (err) {
    console.error("get NGO by id/slug error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch NGO."
    });
  }
};

// GET /api/ngos/me
exports.getMine = async (req, res) => {
  try {
    const userId = req.auth?.userId;

    const [ngo, user] = await Promise.all([
      NGO.findOne({ userId }).lean(),
      User.findById(userId).lean()
    ]);

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO profile not found."
      });
    }

    res.json({
      success: true,
      data: {
        ...serializeNgo(ngo),
        representativeName: user?.name || "",
        email: user?.email || "",
        phone: user?.phone || ngo.contact || "",
        causes: Array.isArray(user?.causes) && user.causes.length ? user.causes : ngo.tags || [],
        ngoName: ngo.name || user?.ngoName || "",
        profileImageUrl: ngo.imageUrl || ""
      }
    });
  } catch (err) {
    console.error("getMine NGO error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch NGO profile."
    });
  }
};

// POST /api/ngos
exports.create = async (req, res) => {
  try {
    const { name, cause, state, city, about, tags, contact, address } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required."
      });
    }

    const ngo = await NGO.create({
      userId: req.auth?.userId || null,
      name: normalizeText(name),
      cause: normalizeText(cause),
      state: normalizeText(state),
      city: normalizeText(city),
      verified: false,
      verificationStatus: "pending",
      rating: 4.0,
      events: 0,
      tags: Array.isArray(tags)
        ? tags.map((tag) => normalizeText(tag)).filter(Boolean)
        : [],
      about: normalizeText(about),
      contact: normalizeText(contact),
      address: normalizeText(address)
    });

    res.status(201).json({
      success: true,
      message: "NGO created successfully.",
      data: serializeNgo(ngo.toObject())
    });
  } catch (err) {
    console.error("create NGO error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to create NGO."
    });
  }
};

// PUT /api/ngos/me
exports.updateMine = async (req, res) => {
  try {
    const userId = req.auth?.userId;
    const body = req.body || {};

    const ngo = await NGO.findOne({ userId });
    const user = await User.findById(userId);

    if (!ngo || !user) {
      return res.status(404).json({
        success: false,
        message: "NGO profile not found."
      });
    }

    const ngoName = normalizeText(body.ngoName || body.name || ngo.name);
    const representativeName = normalizeText(body.representativeName || body.name || user.name);
    const phone = normalizeText(body.phone || ngo.contact || user.phone);
    const city = normalizeText(body.city || ngo.city || user.city);
    const state = normalizeText(body.state || ngo.state || user.state);
    const address = normalizeText(body.address || ngo.address || user.address);
    const registrationNumber = normalizeText(body.registrationNumber || ngo.registrationNumber || user.registrationNumber);
    const documentsLink = normalizeText(body.documentsLink || ngo.documentsLink || user.documentsLink);
    const about = normalizeText(body.about || ngo.about || user.about);
    const causes = normalizeArray(body.causes || body.tags || ngo.tags || []);
    const primaryCause = normalizeLower(body.cause || causes[0] || ngo.cause);

    ngo.name = ngoName;
    ngo.contact = phone;
    ngo.city = city;
    ngo.state = state;
    ngo.address = address;
    ngo.registrationNumber = registrationNumber;
    ngo.documentsLink = documentsLink;
    ngo.about = about;
    ngo.tags = causes;
    ngo.cause = primaryCause;

    if (req.file) {
      ngo.imageUrl = `/uploads/ngos/${req.file.filename}`;
    }

    await ngo.save();

    user.name = representativeName;
    user.phone = phone;
    user.city = city;
    user.state = state;
    user.address = address;
    user.ngoName = ngoName;
    user.registrationNumber = registrationNumber;
    user.documentsLink = documentsLink;
    user.causes = causes;
    user.about = about;

    await user.save();

    res.json({
      success: true,
      message: "NGO profile updated successfully.",
      data: {
        ...serializeNgo(ngo.toObject()),
        representativeName: user.name,
        email: user.email,
        phone: user.phone,
        causes: user.causes || causes,
        ngoName: ngo.name,
        profileImageUrl: ngo.imageUrl || ""
      }
    });
  } catch (err) {
    console.error("updateMine NGO error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update NGO profile."
    });
  }
};

// POST /api/ngos/upload-image
exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No image uploaded"
      });
    }

    const userId = req.auth?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });
    }

    const ngo = await NGO.findOne({ userId });

    if (!ngo) {
      return res.status(404).json({
        success: false,
        message: "NGO not found"
      });
    }

    ngo.imageUrl = `/uploads/ngos/${req.file.filename}`;
    await ngo.save();

    res.json({
      success: true,
      message: "Image uploaded successfully",
      data: serializeNgo(ngo.toObject())
    });
  } catch (err) {
    console.error("upload NGO image error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to upload image"
    });
  }
};