/**
 * Upload Middleware
 * Configures multer disk storage for file uploads.
 * Separated from server.js so it can be shared across multiple routes.
 */

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
const contractsDir = path.join(uploadsDir, 'contracts');
const documentsDir = path.join(uploadsDir, 'documents');

// Ensure upload directories exist
[uploadsDir, contractsDir, documentsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const dest = req.path.includes('contract') ? contractsDir : documentsDir;
    cb(null, dest);
  },
  filename(req, file, cb) {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter(req, file, cb) {
    if (req.path.includes('contract') && file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed for contracts'));
    }
    cb(null, true);
  },
});

module.exports = { upload, uploadsDir };
