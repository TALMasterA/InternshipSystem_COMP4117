/**
 * server.js — Entry Point
 *
 * All business logic lives in:
 *   routes/auth.js        — POST /api/login
 *   routes/submissions.js — Submission CRUD, approval, downloads
 *   routes/contracts.js   — Phase 2 contract upload & listing
 *   routes/exports.js     — Bulk PDF / CSV exports
 *   routes/uploads.js     — Azure Blob Storage upload/download
 *   middleware/upload.js  — Multer disk-storage configuration
 *   models/               — Mongoose schemas (Submission, Contract, User)
 *   config/database.js    — MongoDB connection
 *   utils/azure-blob.js   — Azure Blob Storage utilities
 */

require('dotenv').config();

const express   = require('express');
const cors      = require('cors');
const path      = require('path');
const fs        = require('fs');
const multer    = require('multer');
const connectDB = require('./config/database.js');

const { uploadsDir }   = require('./middleware/upload.js');
const { getStorageDiagnostics } = require('./utils/azure-blob.js');
const authRoutes       = require('./routes/auth.js');
const submissionRoutes = require('./routes/submissions.js');
const contractRoutes   = require('./routes/contracts.js');
const exportRoutes     = require('./routes/exports.js');
const adminRoutes      = require('./routes/admin.js');
const uploadRoutes     = require('./routes/uploads.js');

const app = express();

// ─── Core Middleware ─────────────────────────────────────────────────────────

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5002',
  'https://purple-flower-01be3eb00.6.azurestaticapps.net',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    // Allow localhost/127.0.0.1 for local development even when Vite auto-bumps ports.
    if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Handle preflight requests for all routes
app.options('*', cors());

app.use(express.json());

// Serve built SPA (dist/) or fallback to public/ in dev
const publicDir = path.join(__dirname, 'public');
const distDir   = path.join(__dirname, 'dist');
app.use(express.static(fs.existsSync(distDir) ? distDir : publicDir));

// ─── API Routes ──────────────────────────────────────────────────────────────

app.use('/api', authRoutes);
app.use('/api', submissionRoutes);
app.use('/api', contractRoutes);
app.use('/api', exportRoutes);
app.use('/api', adminRoutes);
app.use('/api', uploadRoutes);

// Serve uploaded files
app.use('/uploads', express.static(uploadsDir));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const storageDiag = getStorageDiagnostics();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    storage: {
      configured: storageDiag.isConfigured,
      containerName: storageDiag.containerName,
      checkedEnvKeys: storageDiag.checkedKeys,
      foundKeys: storageDiag.foundKeys.map(k => ({ key: k.key, hasAccountName: k.hasAccountName })),
      prefixedKeys: storageDiag.prefixedKeys.map(k => ({ key: k.key, isStorageLike: k.isStorageLike })),
    },
  });
});

// ─── Template Downloads ──────────────────────────────────────────────────────
app.get('/api/templates/phase2-agreement', (req, res) => {
  const templatePath = path.join(__dirname, '../Appendix A Application form and agreement template_WH 2.docx');
  if (fs.existsSync(templatePath)) {
    res.download(templatePath, 'Phase2_Agreement_Template.docx');
  } else {
    res.status(404).json({ error: 'Template not found' });
  }
});

// ─── Favicon ─────────────────────────────────────────────────────────────────

app.get('/favicon.ico', (req, res) => {
  const favPath = path.join(publicDir, 'favicon.ico');
  if (fs.existsSync(favPath)) return res.sendFile(favPath);
  res.sendStatus(204);
});

// ─── SPA Fallback ─────────────────────────────────────────────────────────────
// Must come AFTER all /api routes so it only catches client-side navigation.

app.get('*', (req, res) => {
  const indexDist   = path.join(distDir, 'index.html');
  const indexPublic = path.join(publicDir, 'index.html');
  if (fs.existsSync(indexDist))   return res.sendFile(indexDist);
  if (fs.existsSync(indexPublic)) return res.sendFile(indexPublic);
  res.status(404).send('Index file not found');
});

// ─── Error Handler ────────────────────────────────────────────────────────────

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large (max 10 MB)' });
  }
  console.error('[server] Unhandled error:', err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ─── Start ───────────────────────────────────────────────────────────────────

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5002;

function startServer(port, attempt = 0, maxAttempts = 10) {
  app
    .listen(port)
    .on('listening', () => console.log(`[server] Running on http://localhost:${port}`))
    .on('error', (err) => {
      if (err.code === 'EADDRINUSE' && attempt < maxAttempts) {
        console.warn(`[server] Port ${port} in use, trying ${port + 1}…`);
        setTimeout(() => startServer(port + 1, attempt + 1, maxAttempts), 200);
      } else {
        console.error('[server] Failed to start:', err);
        process.exit(1);
      }
    });
}

async function main() {
  await connectDB();
  startServer(DEFAULT_PORT);
}

main();

