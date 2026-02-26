/**
 * Submissions Routes
 * GET    /api/submissions
 * GET    /api/submission/:id
 * POST   /api/submit-internship-form
 * POST   /api/submission/:id/approval
 * GET    /api/submission/:id/download/csv
 * GET    /api/submission/:id/download/pdf
 */

const express = require('express');
const PDFDocument = require('pdfkit');
const { upload } = require('../middleware/upload.js');
const store = require('../data/store.js');

const router = express.Router();

// ─── List all submissions (PO queue) ────────────────────────────────────────

router.get('/submissions', (req, res) => {
  const list = store.getAll().map((s) => ({
    id: s.id,
    student: s.studentName,
    organization: s.organization,
    position: s.position,
    status: s.status || 'Pending',
  }));
  res.json(list);
});

// ─── Get single submission ───────────────────────────────────────────────────

router.get('/submission/:id', (req, res) => {
  const record = store.getById(req.params.id);
  if (!record) return res.status(404).json({ error: 'Submission not found' });
  res.json(record);
});

// ─── Submit internship form ──────────────────────────────────────────────────

router.post('/submit-internship-form', upload.single('file'), (req, res) => {
  try {
    const formData = JSON.parse(req.body.data);

    const record = store.create({
      studentName: formData.fullName || '',
      studentId: formData.studentId || '',
      organization: formData.organizationName || '',
      position: formData.positionTitle || '',
      duration: formData.duration || '',
      validationChecklist: [],
      ...(req.file && { uploadedFile: req.file.filename }),
    });

    res.json({ success: true, message: 'Form submitted successfully', submissionId: record.id });
  } catch (err) {
    console.error('[submissions] Submit error:', err.message);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

// ─── Save PO approval decision ───────────────────────────────────────────────

router.post('/submission/:id/approval', (req, res) => {
  const record = store.getById(req.params.id);
  if (!record) return res.status(404).json({ error: 'Submission not found' });

  const { approval, message } = req.body;
  const validValues = ['approved', 'rejected', 'pending'];
  if (approval && !validValues.includes(approval)) {
    return res.status(400).json({ error: 'Invalid approval value' });
  }

  const statusMap = { approved: 'Approved', rejected: 'Rejected', pending: 'Pending' };
  const updated = store.update(req.params.id, {
    teacherApproval: approval === 'pending' ? null : approval,
    teacherMessage: message || '',
    status: statusMap[approval] || 'Pending',
  });

  res.json({ success: true, submission: updated });
});

// ─── Download single submission as CSV ──────────────────────────────────────

router.get('/submission/:id/download/csv', (req, res) => {
  const s = store.getById(req.params.id);
  if (!s) return res.status(404).json({ error: 'Submission not found' });

  const rows = [
    ['Student Name',    s.studentName],
    ['Student ID',      s.studentId],
    ['Organization',    s.organization],
    ['Position',        s.position],
    ['Duration',        s.duration],
    ['Status',          s.status || 'Pending'],
    ['Teacher Approval',s.teacherApproval || 'pending'],
    ['Teacher Message', s.teacherMessage || ''],
  ];

  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId || req.params.id}.csv"`);
  res.send(csv);
});

// ─── Download single submission as PDF ──────────────────────────────────────

router.get('/submission/:id/download/pdf', (req, res) => {
  const s = store.getById(req.params.id);
  if (!s) return res.status(404).json({ error: 'Submission not found' });

  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId || req.params.id}.pdf"`);
  doc.pipe(res);

  doc.fontSize(18).text('Internship Submission', { align: 'left' }).moveDown();
  doc.fontSize(12)
    .text(`Student: ${s.studentName} (${s.studentId})`)
    .text(`Organization: ${s.organization}`)
    .text(`Position: ${s.position}`)
    .text(`Duration: ${s.duration}`)
    .moveDown();

  doc.text('Validation Checklist:');
  (s.validationChecklist || []).forEach((item, i) => doc.text(`${i + 1}. ${item}`));
  doc.moveDown();

  doc.text(`Approval: ${s.teacherApproval || 'pending'}`);
  doc.text(`Message: ${s.teacherMessage || ''}`);
  doc.end();
});

module.exports = router;
