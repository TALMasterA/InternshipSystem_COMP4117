require('dotenv').config();
const connectDB = require('./config/database.js');
const User = require('./models/User.js');

connectDB().then(async () => {
  const users = await User.find().select('email password');
  console.log('User passwords status:');
  users.forEach(u => {
    const pwd = String(u.password);
    const status = pwd.startsWith('$2') ? 'HASHED ✓' : 'PLAINTEXT ✗';
    console.log(`  ${u.email}: ${status} (first 20 chars: ${pwd.substring(0, 20)})`);
  });
  process.exit(0);
}).catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
});
