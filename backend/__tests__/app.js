/**
 * Creates an Express app instance for testing (without starting HTTP server
 * or connecting to the real database).
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('../routes/auth.js');
const submissionRoutes = require('../routes/submissions.js');
const contractRoutes = require('../routes/contracts.js');
const exportRoutes = require('../routes/exports.js');
const adminRoutes = require('../routes/admin.js');

function createTestApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Mount API routes exactly as the real server does
  app.use('/api', authRoutes);
  app.use('/api', submissionRoutes);
  app.use('/api', contractRoutes);
  app.use('/api', exportRoutes);
  app.use('/api', adminRoutes);

  // Error handler
  app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large (max 10 MB)' });
    }
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

module.exports = createTestApp;
