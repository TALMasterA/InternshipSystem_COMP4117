/**
 * Backfill missing/invalid userId values in Phase1FormDB.users.
 * Usage: node backfill-userids.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/database.js');
const User = require('./models/User.js');

const USER_ID_REGEX = /^\d{8}$/;

function randomEightDigitId() {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

async function generateUniqueUserId(seenIds) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = randomEightDigitId();
    if (seenIds.has(candidate)) continue;

    const exists = await User.exists({ userId: candidate });
    if (!exists) {
      seenIds.add(candidate);
      return candidate;
    }
  }

  throw new Error('Unable to generate a unique 8-digit user ID');
}

async function backfillUserIds() {
  await connectDB();

  const users = await User.find().select('_id email userId').sort({ _id: 1 }).lean();
  const seenIds = new Set();
  let updated = 0;

  for (const user of users) {
    const current = String(user.userId || '').trim();
    if (USER_ID_REGEX.test(current) && !seenIds.has(current)) {
      seenIds.add(current);
      continue;
    }

    const nextUserId = await generateUniqueUserId(seenIds);
    await User.findByIdAndUpdate(user._id, { userId: nextUserId });
    updated += 1;
    console.log(`[backfill-userids] ${user.email} -> ${nextUserId}`);
  }

  console.log(`[backfill-userids] scanned=${users.length} updated=${updated}`);
  await mongoose.disconnect();
}

backfillUserIds().catch(async (err) => {
  console.error('[backfill-userids] error:', err.message);
  try {
    await mongoose.disconnect();
  } catch (_) {
    // ignore disconnect errors
  }
  process.exit(1);
});
