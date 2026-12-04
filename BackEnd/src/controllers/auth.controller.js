const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../../models/User.model");
const Session = require("../../models/Session.model");
const NGO = require("../../models/NGO.model");

const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);

// ================= HELPERS =================
function makeToken() {
  return crypto.randomBytes(24).toString("hex");
}

function getTokenFromHeader(req) {
  return (req.headers.authorization || "").replace("Bearer ", "").trim();
}

function splitCsv(value = "") {
  return String(value)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function normalizeText(value = "") {
  return String(value || "").trim();
}

function normalizeArray(value) {
  if (Array.isArray(value)) {
    return value.map((x) => String(x).trim()).filter(Boolean);
  }
  return splitCsv(value);
}

// ================= REGISTER =================
exports.register = async (req, res) => {
  try {
    const {
      role,
      name,
      email,
      password,
      phone,
      city,
      state,
      address,
      skills,
      availability,
      ngoName,
      registrationNumber,
      documentsLink,
      causes,
      about
    } = req.body || {};

    if (!role || !name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "role, name, email, password required"
      });
    }

    if (role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin registration not allowed"
      });
    }

    const normalizedEmail = normalizeText(email).toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const normalizedCauses = normalizeArray(causes);
    const normalizedSkills = normalizeArray(skills);

    const newUser = await User.create({
      role: normalizeText(role),
      name: normalizeText(name),
      email: normalizedEmail,
      password: hashedPassword,
      status: "active",
      phone: normalizeText(phone),
      city: normalizeText(city),
      state: normalizeText(state),
      address: normalizeText(address),
      skills: normalizedSkills,
      availability: normalizeText(availability),
      ngoName: normalizeText(ngoName),
      registrationNumber: normalizeText(registrationNumber),
      documentsLink: normalizeText(documentsLink),
      causes: normalizedCauses,
      about: normalizeText(about)
    });

    if (newUser.role === "ngo") {
      const imageUrl =
        req.file && req.file.filename
          ? `/uploads/ngos/${req.file.filename}`
          : "";

      await NGO.create({
        userId: newUser._id,
        name: newUser.ngoName || newUser.name,
        cause: normalizedCauses[0] || "",
        state: newUser.state || "",
        city: newUser.city || "",
        verified: false,
        verificationStatus: "pending",
        rating: 4,
        events: 0,
        tags: normalizedCauses,
        about: newUser.about || "",
        imageUrl,
        contact: newUser.phone || newUser.email || "",
        address: newUser.address || "",
        registrationNumber: newUser.registrationNumber || "",
        documentsLink: newUser.documentsLink || ""
      });
    }

    const token = makeToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);

    await Session.create({
      token,
      userId: newUser._id,
      role: newUser.role,
      expiresAt
    });

    res.json({
      success: true,
      message: "Registration successful",
      data: {
        token,
        userId: newUser._id,
        role: newUser.role,
        name: newUser.name,
        email: newUser.email,
        verificationStatus: newUser.role === "ngo" ? "pending" : "approved"
      }
    });
  } catch (error) {
    console.error("register error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ================= LOGIN =================
exports.login = async (req, res) => {
  try {
    const { role, email, password } = req.body;

    if (!role || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "role, email, password required"
      });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
      role
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    if (user.status === "blocked") {
      return res.status(403).json({
        success: false,
        message: "Account blocked"
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    if (user.role === "ngo") {
      const ngo = await NGO.findOne({ userId: user._id });

      if (!ngo || ngo.verificationStatus !== "approved") {
        return res.status(403).json({
          success: false,
          message: "Admin has not approved your account yet"
        });
      }
    }

    let verificationStatus = "approved";

    if (user.role === "ngo") {
      const ngo = await NGO.findOne({ userId: user._id });
      verificationStatus = ngo?.verificationStatus || "pending";
    }

    const token = makeToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);

    await Session.create({
      token,
      userId: user._id,
      role: user.role,
      expiresAt
    });

    res.json({
      success: true,
      message: "Login successful",
      data: {
        token,
        userId: user._id,
        role: user.role,
        name: user.name,
        email: user.email,
        verificationStatus,
        expiresAt: expiresAt.toISOString()
      }
    });
  } catch (error) {
    console.error("login error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ================= ME =================
exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.auth.userId).lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    let verificationStatus = "approved";

    if (user.role === "ngo") {
      const ngo = await NGO.findOne({ userId: user._id });
      verificationStatus = ngo?.verificationStatus || "pending";
    }

    res.json({
      success: true,
      data: {
        id: user._id,
        role: user.role,
        name: user.name,
        email: user.email,
        verificationStatus
      }
    });
  } catch (error) {
    console.error("me error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ================= LOGOUT =================
exports.logout = async (req, res) => {
  try {
    const token = getTokenFromHeader(req);

    if (token) {
      await Session.deleteOne({ token }).catch(() => {});
    }

    res.json({
      success: true,
      message: "Logged out successfully"
    });
  } catch (error) {
    console.error("logout error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ================= UPDATE PROFILE =================
exports.updateMe = async (req, res) => {
  try {
    const user = await User.findById(req.auth.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    const body = req.body || {};

    if (body.name !== undefined) user.name = normalizeText(body.name);
    if (body.phone !== undefined) user.phone = normalizeText(body.phone);
    if (body.city !== undefined) user.city = normalizeText(body.city);
    if (body.state !== undefined) user.state = normalizeText(body.state);
    if (body.address !== undefined) user.address = normalizeText(body.address);
    if (body.about !== undefined) user.about = normalizeText(body.about);

    await user.save();

    if (user.role === "ngo") {
      const ngo = await NGO.findOne({ userId: user._id });

      if (ngo) {
        ngo.name = user.ngoName || user.name;
        ngo.city = user.city || ngo.city;
        ngo.state = user.state || ngo.state;
        ngo.address = user.address || "";
        ngo.contact = user.phone || user.email || "";
        ngo.about = user.about || "";
        await ngo.save();
      }
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      data: user
    });
  } catch (error) {
    console.error("updateMe error:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};