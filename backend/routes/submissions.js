/**
 * Submissions Routes
 */

const express     = require('express');
const PDFDocument = require('pdfkit');
const { upload }  = require('../middleware/upload.js');
const Submission  = require('../models/Submission.js');

const router = express.Router();

router.get('/submissions', async (req, res) => {
  try {
    const list = await Submission.find().sort({ _id: -1 }).lean();
    res.json(list.map((s) => ({
      id: s._id, student: s.studentName,
      organization: s.organization, position: s.position, status: s.status,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

router.get('/submission/:id', async (req, res) => {
  try {
    const record = await Submission.findById(req.params.id).lean();
    if (!record) return res.status(404).json({ error: 'Submission not found' });
    res.json({ ...record, id: record._id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch submission' });
  }
});

router.post('/submit-internship-form', upload.single('file'), async (req, res) => {
  try {
    const formData = JSON.parse(req.body.data);
    const record = await Submission.create({
      studentName:       formData.fullName          || '',
      studentId:         String(formData.studentId  || ''),
      programme:         formData.programme         || '',
      organization:      formData.organizationName  || '',
      website:           formData.website           || '',
      position:          formData.positionTitle     || '',
      duration:          formData.duration          || '',
      hoursPerWeek:      String(formData.hoursPerWeek || ''),
      supervisorName:    formData.supervisorName    || '',
      supervisorEmail:   formData.supervisorEmail   || '',
      supervisorPhone:   String(formData.supervisorPhone || ''),
      description:       formData.description       || '',
      confirmNotStarted: !!formData.confirmNotStarted,
      confirmCompliance: !!formData.confirmCompliance,
      validationChecklist: [],
      ...(req.file && { uploadedFile: req.file.filename }),
    });
    res.json({ success: true, message: 'Form submitted successfully', submissionId: record._id });
  } catch (err) {
    console.error('[submissions] Submit error:', err.message);
    res.status(500).json({ error: 'Failed to submit form' });
  }
});

router.post('/submission/:id/approval', async (req, res) => {
  try {
    const { approval, message } = req.body;
    const validValues = ['approved', 'rejected', 'pending'];
    if (approval && !validValues.includes(approval)) {
      return res.status(400).json({ error: 'Invalid approval value' });
    }
    const statusMap = { approved: 'Approved', rejected: 'Rejected', pending: 'Pending' };
    const updated = await Submission.findByIdAndUpdate(
      req.params.id,
      { teacherApproval: approval === 'pending' ? null : approval,
        teacherMessage: message || '', status: statusMap[approval] || 'Pending' },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Submission not found' });
    res.json({ success: true, submission: { ...updated.toObject(), id: updated._id } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save approval' });
  }
});

router.get('/submission/:id/download/csv', async (req, res) => {
  try {
    const s = await Submission.findById(req.params.id).lean();
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    const rows = [
      ['Student Name', s.studentName], ['Student ID', s.studentId],
      ['Organization', s.organization], ['Position', s.position],
      ['Duration', s.duration], ['Status', s.status || 'Pending'],
      ['Teacher Approval', s.teacherApproval || 'pending'],
      ['Teacher Message', s.teacherMessage || ''],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId}.csv"`);
    res.send(csv);
  } catch (err) { res.status(500).json({ error: 'Failed to generate CSV' }); }
});

router.get('/submission/:id/download/pdf', async (req, res) => {
  try {
    const s = await Submission.findById(req.params.id).lean();
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId}.pdf"`);
    doc.pipe(res);
    doc.fontSize(18).text('Internship Submission', { align: 'left' }).moveDown();
    doc.fontSize(12)
      .text(`Student: ${s.studentName} (${s.studentId})`)
      .text(`Organization: ${s.organization}`)
      .text(`Position: ${s.position}`)
      .text(`Duration: ${s.duration}`).moveDown();
    doc.text('Validation Checklist:');
    (s.validationChecklist || []).forEach((item, i) => doc.text(`${i + 1}. ${item}`));
    doc.moveDown();
    doc.text(`Approval: ${s.teacherApproval || 'pending'}`);
    doc.text(`Message: ${s.teacherMessage || ''}`);
    doc.end();
  } catch (err) { res.status(500).json({ error: 'Failed to generate PDF' }); }
});

module.exports = router;
