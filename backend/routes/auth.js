/**
 * Auth Routes
 * POST /api/login
 * POST /api/users        (admin: create user)
 * GET  /api/users        (admin: list users)
 * DELETE /api/users/:id  (admin: delete user)
 *
 * Passwords are hashed with bcrypt (cost factor 10).
 * On startup, migratePasswords() rehashes any plaintext passwords that were
 * inserted directly into the database (e.g. via MongoDB Compass).
 * Login also handles plaintext on-the-fly and upgrades them automatically.
 */

const express = require("express");
const bcrypt  = require("bcrypt");
const User    = require("../models/User.js");
const { sendEnrollmentEmail } = require("../utils/email.js");

const SALT_ROUNDS = 10;
const USER_ID_REGEX = /^\d{8}$/;
const router = express.Router();

function randomEightDigitId() {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

async function generateUniqueUserId(seenIds = new Set()) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidate = randomEightDigitId();
    if (seenIds.has(candidate)) continue;

    const exists = await User.exists({ userId: candidate });
    if (!exists) {
      seenIds.add(candidate);
      return candidate;
    }
  }

  throw new Error("Unable to allocate a unique 8-digit user ID");
}

// ─── Startup migration ───────────────────────────────────────────────────────
// Re-hash any passwords that were stored in plaintext (not bcrypt hashes).
// Bcrypt hashes always start with "$2b$" or "$2a$".

async function migratePasswords() {
  const users = await User.find().lean();
  if (users.length === 0) {
    console.log("[auth] No users found in database. Add users via POST /api/users or directly in MongoDB.");
    return;
  }
  let migratedPasswords = 0;
  let migratedUserIds = 0;
  const seenIds = new Set();

  for (const user of users) {
    const updates = {};

    // Convert password to string in case it's stored as a number in DB
    const pwd = String(user.password);
    if (!pwd.startsWith("$2")) {
      updates.password = await bcrypt.hash(pwd, SALT_ROUNDS);
      migratedPasswords++;
    }

    const currentUserId = String(user.userId || "").trim();
    const hasValidUniqueId = USER_ID_REGEX.test(currentUserId) && !seenIds.has(currentUserId);

    if (hasValidUniqueId) {
      seenIds.add(currentUserId);
    } else {
      updates.userId = await generateUniqueUserId(seenIds);
      migratedUserIds++;
    }

    if (Object.keys(updates).length > 0) {
      await User.findByIdAndUpdate(user._id, updates);
    }
  }

  if (migratedPasswords > 0) {
    console.log(`[auth] Migrated ${migratedPasswords} user(s) from plaintext to hashed passwords`);
  } else {
    console.log(`[auth] ${users.length} user(s) loaded from database — all passwords are hashed`);
  }

  if (migratedUserIds > 0) {
    console.log(`[auth] Assigned missing/invalid user IDs for ${migratedUserIds} user(s)`);
  } else {
    console.log("[auth] All users already have valid unique 8-digit user IDs");
  }
}

migratePasswords().catch((err) => console.error("[auth] Password migration failed:", err.message));

// ─── POST /api/login ─────────────────────────────────────────────────────────

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email and password are required" });

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('email password role name userId');
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    // Convert password to string in case it's stored as a number in DB
    const storedPassword = String(user.password);
    const inputPassword = String(password);

    let match = false;
    if (storedPassword.startsWith("$2")) {
      // Normal case: bcrypt hash stored in DB
      match = await bcrypt.compare(inputPassword, storedPassword);
    } else {
      // Plaintext password in DB (inserted directly without hashing) — compare
      // directly, then upgrade to bcrypt so future logins use the hash.
      match = (inputPassword === storedPassword);
      if (match) {
        const hashed = await bcrypt.hash(inputPassword, SALT_ROUNDS);
        await User.findByIdAndUpdate(user._id, { password: hashed });
        console.log(`[auth] Auto-upgraded plaintext password to bcrypt for ${user.email}`);
      }
    }

    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    res.json({ success: true, role: user.role, name: user.name, email: user.email, userId: user.userId });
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
  const { email, password, role, name, userId } = req.body;
  if (!email || !password || !role)
    return res.status(400).json({ error: "email, password and role are required" });

  const normalizedUserId = String(userId || "").trim();
  if (normalizedUserId && !USER_ID_REGEX.test(normalizedUserId)) {
    return res.status(400).json({ error: "userId must be an 8-digit number" });
  }

  try {
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ error: "A user with that email already exists" });

    if (normalizedUserId) {
      const existingId = await User.findOne({ userId: normalizedUserId });
      if (existingId) return res.status(409).json({ error: "A user with that userId already exists" });
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const userPayload = {
      email: email.toLowerCase().trim(),
      password: hashed,
      role,
      name: name || "",
    };
    if (normalizedUserId) userPayload.userId = normalizedUserId;

    const user = await User.create(userPayload);

    // Send enrollment notification email (non-blocking - don't fail user creation if email fails)
    const emailResult = await sendEnrollmentEmail({
      to: user.email,
      name: user.name,
      userId: user.userId,
    });

    res.status(201).json({ 
      success: true, 
      user: { id: user._id, email: user.email, role: user.role, name: user.name, userId: user.userId },
      emailSent: emailResult.success,
    });
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.userId) {
      return res.status(409).json({ error: "A user with that userId already exists" });
    }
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

// ─── GET /api/users/:id  (get single user — admin only) ──────────────────────

router.get("/users/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password").lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ ...user, id: user._id });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// ─── PATCH /api/users/:id  (update user — admin only) ────────────────────────

router.patch("/users/:id", async (req, res) => {
  const { email, password, role, name } = req.body;
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    // Update fields if provided
    if (email) {
      // Check if email is taken by another user
      const existing = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
      if (existing) return res.status(409).json({ error: "Email already in use by another user" });
      user.email = email.toLowerCase().trim();
    }
    if (password) {
      user.password = await bcrypt.hash(password, SALT_ROUNDS);
    }
    if (role && ['student', 'po', 'admin'].includes(role)) {
      user.role = role;
    }
    if (name !== undefined) {
      user.name = name;
    }

    await user.save();
    res.json({ 
      success: true, 
      user: { id: user._id, email: user.email, role: user.role, name: user.name, userId: user.userId } 
    });
  } catch (err) {
    console.error("[auth] Update user error:", err.message);
    res.status(500).json({ error: "Failed to update user" });
  }
});

module.exports = router;
