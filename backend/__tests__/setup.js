/**
 * Test Setup — shared MongoDB Memory Server instance
 *
 * Provides helper functions to connect/disconnect a temporary in-memory
 * MongoDB instance so every test suite can run in isolation without a real DB.
 */

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongoServer;

/**
 * Start the in-memory MongoDB server and connect Mongoose.
 */
async function connectTestDB() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
}

/**
 * Drop all collections and close the connection.
 */
async function closeTestDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongoServer) await mongoServer.stop();
}

/**
 * Clear all collections between tests.
 */
async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

module.exports = { connectTestDB, closeTestDB, clearTestDB };
