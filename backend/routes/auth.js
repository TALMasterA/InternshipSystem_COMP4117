/**
 * Auth Routes
 * POST /api/login
 * POST /api/users        (admin: create user)
 * GET  /api/users        (admin: list users)
 * DELETE /api/users/:id  (admin: delete user)
 *
 * Passwords are hashed with bcrypt (cost factor 10).
 * On startup, seedUsers() creates default accounts if none exist,
 * and migrates any legacy plaintext passwords automatically.
 */

const express = require("express");
const bcrypt  = require("bcrypt");
const User    = require("../models/User.js");

const SALT_ROUNDS = 10;
const router = express.Router();

// ─── Default accounts ────────────────────────────────────────────────────────

const DEFAULT_USERS = [
  { email: "po@example.com",      password: "password123", role: "po",      name: "Programme Officer" },
  { email: "student@example.com", password: "password123", role: "student", name: "John Student"      },
  { email: "admin@example.com",   password: "admin123",    role: "admin",   name: "Admin"             },
];

async function seedUsers() {
  const count = await User.countDocuments();

  if (count === 0) {
    // First run — seed all default users with hashed passwords
    const hashed = await Promise.all(
      DEFAULT_USERS.map(async (u) => ({ ...u, password: await bcrypt.hash(u.password, SALT_ROUNDS) }))
    );
    await User.insertMany(hashed);
    console.log("[auth] Default users seeded with hashed passwords");
    return;
  }

  // Migrate any users whose passwords are still stored in plaintext
  // (bcrypt hashes always start with '$2b$' or '$2a$')
  const users = await User.find().lean();
  let migrated = 0;
  for (const user of users) {
    if (!user.password.startsWith("$2")) {
      const hashed = await bcrypt.hash(user.password, SALT_ROUNDS);
      await User.findByIdAndUpdate(user._id, { password: hashed });
      migrated++;
    }
  }
  if (migrated > 0) console.log(`[auth] Migrated ${migrated} user(s) to hashed passwords`);
}

seedUsers().catch((err) => console.error("[auth] Seed failed:", err.message));

// ─── POST /api/login ─────────────────────────────────────────────────────────

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email and password are required" });

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    res.json({ success: true, role: user.role, name: user.name, email: user.email });
  } catch (err) {
    console.error("[auth] Login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// ─── GET /api/users  (list all users — admin only) ───────────────────────────

router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ _id: 1 }).lean();
    res.json(users.map((u) => ({ ...u, id: u._id })));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// ─── POST /api/users  (create user — admin only) ─────────────────────────────

router.post("/users", async (req, res) => {
  const { email, password, role, name } = req.body;
  if (!email || !password || !role)
    return res.status(400).json({ error: "email, password and role are required" });

  try {
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ error: "A user with that email already exists" });

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user   = await User.create({ email: email.toLowerCase().trim(), password: hashed, role, name: name || "" });
    res.status(201).json({ success: true, user: { id: user._id, email: user.email, role: user.role, name: user.name } });
  } catch (err) {
    console.error("[auth] Create user error:", err.message);
    res.status(500).json({ error: "Failed to create user" });
  }
});

// ─── DELETE /api/users/:id  (delete user — admin only) ───────────────────────

router.delete("/users/:id", async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "User not found" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

module.exports = router;
