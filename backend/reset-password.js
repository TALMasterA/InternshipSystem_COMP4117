require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDB = require('./config/database.js');
const User = require('./models/User.js');

async function resetPassword() {
  const email = process.argv[2];
  const newPassword = process.argv[3];
  if (!email || !newPassword) {
    console.error('Usage: node reset-password.js <email> <newPassword>');
    process.exit(1);
  }

  await connectDB();
  const SALT_ROUNDS = 10;
  
  try {
    const user = await User.findOne({ email });
    if (!user) {
      console.log(`User ${email} not found`);
      process.exit(1);
    }
    
    const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await User.findByIdAndUpdate(user._id, { password: hashed });
    
    console.log(`✓ Password reset for ${email}`);
    console.log(`  New password: ${newPassword}`);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

resetPassword();
