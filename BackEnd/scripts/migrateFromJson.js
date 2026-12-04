/**
 * Migrates JSON file data in BackEnd/data/*.json into MongoDB.
 * Usage:
 *   node scripts/migrateFromJson.js
 *
 * Notes:
 * - Safe to run multiple times (upserts users; inserts events/apps best-effort)
 * - Seeds static NGOs if NGO collection is empty.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");

const { connectDB } = require("../src/config/db");
const User = require("../models/User.model");
const NGO = require("../models/NGO.model");
const Event = require("../models/Event.model");
const Donation = require("../models/Donation.model");
const Application = require("../models/Application.model");

const DATA_DIR = path.join(__dirname, "..", "data");

function readJsonSafe(name, fallback = []) {
  try {
    const p = path.join(DATA_DIR, name);
    if (!fs.existsSync(p)) return fallback;
    const raw = fs.readFileSync(p, "utf-8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function seedStaticNgos() {
  const count = await NGO.countDocuments();
  if (count > 0) return;

  const ngosJson = readJsonSafe("ngos.json", []);
  if (ngosJson.length) {
    const docs = ngosJson.map((n) => ({
      name: n.name,
      cause: n.cause || "",
      state: n.state || "",
      city: n.city || "",
      verified: Boolean(n.verified) || n.verificationStatus === "approved",
      verificationStatus:
        n.verificationStatus || (n.verified ? "approved" : "pending"),
      rating: Number(n.rating || 4.0),
      events: Number(n.events || 0),
      tags: Array.isArray(n.tags) ? n.tags : [],
      about: n.about || "",
      contact: n.contact || "",
      address: n.address || "",
    }));
    await NGO.insertMany(docs);
    console.log(`✅ Seeded ${docs.length} NGOs from ngos.json`);
    return;
  }

  console.log(
    "ℹ️ ngos.json not found or empty; NGO seed will happen on first /api/ngos call.",
  );
}

async function migrateUsers() {
  const usersJson = readJsonSafe("users.json", []);
  if (!usersJson.length) return new Map();

  const idMap = new Map(); // oldId -> newObjectId

  for (const u of usersJson) {
    const email = String(u.email || "")
      .trim()
      .toLowerCase();
    if (!email) continue;

    const role = u.role || "donor";
    const name = u.name || "User";

    const updated = await User.findOneAndUpdate(
      { email },
      {
        // ✅ ONLY values that should be set once on first insert
        $setOnInsert: {
          password: u.password || "temporary",
        },
        // ✅ Values safe to update on reruns (NO duplication with $setOnInsert)
        $set: {
          role,
          name,
        },
      },
      { upsert: true, new: true },
    );

    idMap.set(String(u.id || u._id || email), String(updated._id));
  }

  console.log(`✅ Migrated users: ${idMap.size}`);
  return idMap;
}

async function migrateEvents(userIdMap) {
  const eventsJson = readJsonSafe("events.json", []);
  if (!eventsJson.length) return new Map();

  const idMap = new Map(); // oldId -> newObjectId

  for (const e of eventsJson) {
    const ngoUserId = userIdMap.get(String(e.ngoUserId)) || null;
    if (!ngoUserId) continue;

    const created = await Event.create({
      ngoUserId,
      title: e.title || "Untitled",
      description: e.description || "",
      date: e.date || "",
      time: e.time || "",
      city: e.city || "",
      state: e.state || "",
      cause: (e.cause || "").toLowerCase(),
      mode: (e.mode || "offline").toLowerCase(),
      slots: Number(e.slots || 0),
      tags: Array.isArray(e.tags) ? e.tags : [],
      status: (e.status || "open").toLowerCase(),
    });

    idMap.set(String(e.id), String(created._id));
  }

  console.log(`✅ Migrated events: ${idMap.size}`);
  return idMap;
}

async function migrateApplications(userIdMap, eventIdMap) {
  const appsJson = readJsonSafe("applications.json", []);
  if (!appsJson.length) return;

  let ok = 0;
  for (const a of appsJson) {
    const eventId = eventIdMap.get(String(a.eventId));
    const ngoUserId = userIdMap.get(String(a.ngoUserId));
    const volunteerUserId = userIdMap.get(String(a.volunteerUserId));

    if (!eventId || !ngoUserId || !volunteerUserId) continue;

    try {
      await Application.create({
        eventId,
        ngoUserId,
        volunteerUserId,
        status: (a.status || "pending").toLowerCase(),
        note: a.note || "",
      });
      ok++;
    } catch (e) {
      // ignore duplicates
    }
  }

  console.log(`✅ Migrated applications: ${ok}`);
}

async function migrateDonations(userIdMap) {
  const donationsJson = readJsonSafe("donations.json", []);
  if (!donationsJson.length) return;

  const ngos = await NGO.find().lean();
  const byName = new Map(ngos.map((n) => [String(n.name).toLowerCase(), n]));
  const byAny = new Map(ngos.map((n) => [String(n._id), n]));

  let ok = 0;
  for (const d of donationsJson) {
    const donorId = userIdMap.get(String(d.donorId));
    if (!donorId) continue;

    const ngo =
      (d.ngoName ? byName.get(String(d.ngoName).toLowerCase()) : null) ||
      byAny.get(String(d.ngoId)) ||
      null;

    if (!ngo) continue;

    await Donation.create({
      donorId,
      ngoId: ngo._id,
      ngoUserId: ngo.userId || null,
      amount: Number(d.amount || 0),
      status: d.status || "success",
      date: d.date || new Date().toISOString(),
    });
    ok++;
  }

  console.log(`✅ Migrated donations: ${ok}`);
}

async function main() {
  await connectDB();

  await seedStaticNgos();
  const userIdMap = await migrateUsers();
  const eventIdMap = await migrateEvents(userIdMap);
  await migrateApplications(userIdMap, eventIdMap);
  await migrateDonations(userIdMap);

  console.log("🎉 Migration done.");
  process.exit(0);
}

main().catch((e) => {
  console.error("❌ Migration failed:", e);
  process.exit(1);
});
