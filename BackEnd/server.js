require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./src/app");

// 🔥 Import models (ONLY ONCE)
const User = require("./models/User.model");
const Event = require("./models/Event.model");

const PORT = process.env.PORT || 5000;

let server;

// 🔥 Database check route (SAFE TEST ROUTE)
app.get("/db-check", async (req, res) => {
  try {
    const users = await User.find();
    const events = await Event.find();

    res.json({ users, events });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  try {
    // 🔥 Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected successfully");

    // 🔥 Start server
    server = app.listen(PORT, () => {
      console.log(`✅ NGOBridge Backend running on http://localhost:${PORT}`);
    });

    // ✅ Prevent crash on port-in-use and show helpful message
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`❌ Port ${PORT} is already in use.`);
        console.error("✅ Fix: stop the other process using this port, or change PORT in .env");
        console.error("   Windows quick fix: netstat -ano | findstr :5000  then taskkill /PID <PID> /F");
        process.exit(1);
      } else {
        console.error("❌ Server error:", err);
        process.exit(1);
      }
    });

  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  }
}

startServer();

// ✅ Graceful shutdown (Ctrl+C / terminal close)
process.on("SIGINT", async () => {
  try {
    if (server) server.close(() => console.log("🛑 Server closed"));
    await mongoose.disconnect();
    console.log("🛑 MongoDB disconnected");
  } catch (e) {
    // ignore
  } finally {
    process.exit(0);
  }
});
