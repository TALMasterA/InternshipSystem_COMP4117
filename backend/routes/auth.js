/**
 * Auth Routes
 * POST /api/login
 *
 * Users are stored in MongoDB. On first start, seedUsers() creates the default accounts.
 */

const express = require("express");
const User    = require("../models/User.js");

const router = express.Router();

// ─── Seed default accounts if the collection is empty ────────────────────────

async function seedUsers() {
  const count = await User.countDocuments();
  if (count > 0) return;

  await User.insertMany([
    { email: "po@example.com",      password: "password123", role: "po",      name: "Programme Officer" },
    { email: "student@example.com", password: "password123", role: "student", name: "John Student"      },
    { email: "admin@example.com",   password: "admin123",    role: "admin",   name: "Admin"             },
  ]);
  console.log("[auth] Default users seeded");
}

seedUsers().catch((err) => console.error("[auth] Seed failed:", err.message));

// ─── POST /api/login ─────────────────────────────────────────────────────────

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase(), password });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    res.json({ success: true, role: user.role, name: user.name });
  } catch (err) {
    console.error("[auth] Login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

module.exports = router;
