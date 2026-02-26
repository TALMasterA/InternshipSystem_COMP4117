/**
 * Contracts Routes
 * POST /api/submit-contract
 * GET  /api/contracts
 */

const express = require('express');
const { upload } = require('../middleware/upload.js');

const router = express.Router();

// ─── Upload a signed contract (Phase 2) ─────────────────────────────────────

router.post('/submit-contract', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  console.log('[contracts] Uploaded:', req.file.filename);
  res.json({ success: true, message: 'Contract uploaded successfully' });
});

// ─── List contracts (PO Phase 2 queue) ──────────────────────────────────────

router.get('/contracts', (req, res) => {
  // TODO: replace with persistent store when Phase 2 storage is implemented
  const contracts = [
    {
      id: 1,
      studentName: 'John Doe',
      studentId: 'S1234567',
      fileName: 'contract_signed_john.pdf',
      fileUrl: '/uploads/contracts/contract_signed_john.pdf',
      status: 'Pending Review',
    },
  ];
  res.json(contracts);
});

module.exports = router;
