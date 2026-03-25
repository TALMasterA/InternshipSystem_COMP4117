/**
 * Contracts Routes
 */

const express    = require('express');
const { upload } = require('../middleware/upload.js');
const Contract   = require('../models/Contract.js');

const router = express.Router();

router.post('/submit-contract', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const { studentName = '', studentId = '', studentEmail = '', submissionId = null } = req.body;
    await Contract.create({
      studentName, studentId,
      studentEmail,
      submissionId,
      fileName: req.file.originalname,
      fileUrl:  `/uploads/contracts/${req.file.filename}`,
    });
    res.json({ success: true, message: 'Contract uploaded successfully' });
  } catch (err) {
    console.error('[contracts] Upload error:', err.message);
    res.status(500).json({ error: 'Failed to save contract' });
  }
});

router.get('/contracts', async (req, res) => {
  try {
    const contracts = await Contract.find().sort({ _id: -1 }).lean();
    res.json(contracts.map((c) => ({ ...c, id: c._id })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch contracts' });
  }
});

module.exports = router;
