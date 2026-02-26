/**
 * database.js — MongoDB connection via Mongoose
 *
 * Call connectDB() once in server.js before starting the HTTP server.
 * All route files will share the same connection automatically.
 */

const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      '[db] MONGODB_URI is not set.\n' +
      '     Create backend/.env with: MONGODB_URI=mongodb+srv://...'
    );
  }

  // tlsAllowInvalidCertificates is required for Azure Cosmos DB.
  // It is safely ignored when connecting to MongoDB Atlas.
  const options = { tlsAllowInvalidCertificates: true };

  try {
    await mongoose.connect(uri, options);
    console.log('[db] Connected to database');
  } catch (err) {
    console.error('[db] Connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = connectDB;
