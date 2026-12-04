// BackEnd/src/app.js
const express = require("express");
const cors = require("cors");
const path = require("path");

// Routes
const authRoutes = require("./routes/auth.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const ngoRoutes = require("./routes/ngo.routes");
const eventRoutes = require("./routes/events.routes");
const donationRoutes = require("./routes/donations.routes");
const applicationRoutes = require("./routes/applications.routes");
const adminRoutes = require("./routes/admin.routes");
const contactRoutes = require("./routes/contact.routes");
const videoRoutes = require("./routes/videos.routes");
const volunteerRoutes = require("./routes/volunteer.routes");

const app = express();

// Body parser
app.use(express.json());

// CORS
app.use(
  cors({
    origin: true,
    credentials: true
  })
);

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// API routes (primary)
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/ngos", ngoRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/videos", videoRoutes);

// compatibility alias for older volunteer apply pages
app.use("/api/volunteers", volunteerRoutes);

// API routes (versioned mirror)
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/ngos", ngoRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/donations", donationRoutes);
app.use("/api/v1/applications", applicationRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/contact", contactRoutes);
app.use("/api/v1/videos", videoRoutes);
app.use("/api/v1/volunteers", volunteerRoutes);

// Serve FrontEnd from backend
const FRONTEND_ROOT = path.join(__dirname, "..", "..", "FrontEnd");

// Assets
app.use("/assets", express.static(path.join(FRONTEND_ROOT, "assets")));

// Pages
app.use("/public", express.static(path.join(FRONTEND_ROOT, "public")));
app.use("/auth", express.static(path.join(FRONTEND_ROOT, "auth")));
app.use("/volunteer", express.static(path.join(FRONTEND_ROOT, "volunteer")));
app.use("/donor", express.static(path.join(FRONTEND_ROOT, "donor")));
app.use("/ngo", express.static(path.join(FRONTEND_ROOT, "ngo")));
app.use("/admin", express.static(path.join(FRONTEND_ROOT, "admin")));

// Default
app.get("/", (req, res) => {
  res.redirect("/public/index.html");
});

app.get("/test", (req, res) => {
  res.json({ message: "Backend is working properly 🚀" });
});

module.exports = app;