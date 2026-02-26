/**
 * seed-users.js
 * Creates one default user for each role (admin, po/teacher, student)
 * in the MongoDB users collection.
 *
 * Usage:
 *   node seed-users.js
 *
 * Existing users with the same email are skipped (upsert-safe).
 */

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const User     = require("./models/User.js");

const SALT_ROUNDS = 10;

const DEFAULT_USERS = [
  {
    name:     "Admin User",
    email:    "admin@internship.com",
    password: "Admin@1234",
    role:     "admin",
  },
  {
    name:     "Teacher (PO) User",
    email:    "teacher@internship.com",
    password: "Teacher@1234",
    role:     "po",          // "po" = Programme Officer / Teacher
  },
  {
    name:     "Student User",
    email:    "student@internship.com",
    password: "Student@1234",
    role:     "student",
  },
];

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("[seed] MONGODB_URI is not set. Check your .env file.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("[seed] Connected to MongoDB");

  for (const u of DEFAULT_USERS) {
    const exists = await User.findOne({ email: u.email });
    if (exists) {
      console.log(`[seed] SKIP   ${u.role.padEnd(7)}  ${u.email}  (already exists)`);
      continue;
    }

    const hashed = await bcrypt.hash(u.password, SALT_ROUNDS);
    await User.create({ ...u, password: hashed });
    console.log(`[seed] ADDED  ${u.role.padEnd(7)}  ${u.email}  (password: ${u.password})`);
  }

  await mongoose.disconnect();
  console.log("[seed] Done.");
}

seed().catch((err) => {
  console.error("[seed] Error:", err.message);
  process.exit(1);
});
