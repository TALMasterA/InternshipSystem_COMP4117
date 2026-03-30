const mongoose = require('mongoose');

function randomEightDigitId() {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

const userSchema = new mongoose.Schema(
  {
    email:    { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    role:     { type: String, enum: ['student', 'po', 'admin'], required: true },
    name:     { type: String, default: '' },
    userId:   { type: String, required: true, unique: true, trim: true, match: /^\d{8}$/ },
  },
  { timestamps: true }
);

userSchema.pre('validate', async function assignUserId() {
  if (this.userId && /^\d{8}$/.test(String(this.userId).trim())) {
    this.userId = String(this.userId).trim();
    return;
  }

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = randomEightDigitId();
    const exists = await this.constructor.exists({ userId: candidate, _id: { $ne: this._id } });
    if (!exists) {
      this.userId = candidate;
      return;
    }
  }

  throw new Error('Failed to generate a unique 8-digit user ID');
});

module.exports = mongoose.model('User', userSchema);
