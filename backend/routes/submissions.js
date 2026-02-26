/**
 * Submissions Routes
 *
 * GET  /api/submissions               – paginated list (?page, ?limit, ?status, ?year, ?isCurrent)
 * GET  /api/submissions/years         – distinct academic years
 * GET  /api/submission/:id            – single record
 * POST /api/submit-internship-form    – student submits form
 * POST /api/submission/:id/approval   – PO approve / reject
 * PATCH /api/submission/:id           – admin edit any field
 * GET  /api/submission/:id/download/csv
 * GET  /api/submission/:id/download/pdf
 * GET  /api/export/submissions/zip    – all PDFs bundled as ZIP
 */

const express     = require('express');
const PDFDocument = require('pdfkit');
const archiver    = require('archiver');
const { upload }  = require('../middleware/upload.js');
const Submission  = require('../models/Submission.js');

const router = express.Router();

// ─── Simple in-memory cache for academic years (avoids repeat distinct() calls)
let _yearsCache = null;
let _yearsCacheAt = 0;
const YEARS_TTL_MS = 60 * 1000; // 1 minute

function invalidateYearsCache() { _yearsCache = null; }

function currentAcademicYear() {
  const now = new Date();
  const y   = now.getFullYear();
  return now.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

function buildPdfBody(doc, s) {
  const line = (label, value) =>
    doc.fontSize(11).font('Helvetica-Bold').text(`${label}: `, { continued: true })
       .font('Helvetica').text(String(value || '—'));

  line('Student ID',       s.studentId);
  line('Email',            s.studentEmail);
  line('Programme',        s.programme);
  doc.moveDown(0.3);
  line('Organization',     s.organization);
  line('Position',         s.position);
  line('Duration',         s.duration);
  line('Hours / Week',     s.hoursPerWeek);
  doc.moveDown(0.3);
  line('Supervisor',       s.supervisorName);
  line('Supervisor Email', s.supervisorEmail);
  line('Supervisor Phone', s.supervisorPhone);
  doc.moveDown(0.3);
  line('Academic Year',    s.academicYear);
  line('Student Type',     s.isCurrent ? 'Current' : 'Past');
  line('Status',           s.status);
  if (s.teacherMessage) line('PO Feedback', s.teacherMessage);
  if (s.description) {
    doc.moveDown(0.3).fontSize(11).font('Helvetica-Bold').text('Description:');
    doc.fontSize(10).font('Helvetica').text(s.description, { width: 480 });
  }
}

// ─── GET /api/submissions/years ──────────────────────────────────────────────
router.get('/submissions/years', async (req, res) => {
  try {
    const now = Date.now();
    if (!_yearsCache || now - _yearsCacheAt > YEARS_TTL_MS) {
      _yearsCache = (await Submission.distinct('academicYear')).filter(Boolean).sort().reverse();
      _yearsCacheAt = now;
    }
    res.json(_yearsCache);
  } catch (err) { res.status(500).json({ error: 'Failed to fetch years' }); }
});

// ─── GET /api/submissions ─────────────────────────────────────────────────────
router.get('/submissions', async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip  = (page - 1) * limit;

    const filter = {};
    if (req.query.status)    filter.status = req.query.status;
    if (req.query.year)      filter.academicYear = req.query.year;
    if (req.query.isCurrent !== undefined)
      filter.isCurrent = req.query.isCurrent === 'true';
    if (req.query.email)     filter.studentEmail = req.query.email.toLowerCase().trim();

    const [total, list] = await Promise.all([
      Submission.countDocuments(filter),
      Submission.find(filter).sort({ _id: -1 }).skip(skip).limit(limit).lean(),
    ]);

    res.json({
      data: list.map((s) => ({
        id: s._id, student: s.studentName, studentId: s.studentId,
        studentEmail: s.studentEmail, organization: s.organization,
        position: s.position, status: s.status,
        academicYear: s.academicYear, isCurrent: s.isCurrent,
        submittedAt: s.submittedAt,
      })),
      total, page, limit, pages: Math.ceil(total / limit),
    });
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
      studentEmail:      (formData.studentEmail     || '').toLowerCase().trim(),
      programme:         formData.programme         || '',
      organization:      formData.organizationName  || '',
      website:           formData.website           || '',
      position:          formData.positionTitle     || '',
      duration:          formData.duration          || '',
      startDate:         formData.startDate         || '',
      endDate:           formData.endDate           || '',
      hoursPerWeek:      String(formData.hoursPerWeek || ''),
      supervisorName:    formData.supervisorName    || '',
      supervisorEmail:   formData.supervisorEmail   || '',
      supervisorPhone:   String(formData.supervisorPhone || ''),
      description:       formData.description       || '',
      confirmNotStarted: !!formData.confirmNotStarted,
      confirmCompliance: !!formData.confirmCompliance,
      academicYear:      formData.academicYear || currentAcademicYear(),
      isCurrent:         formData.isCurrent !== false,
      isResubmission:    formData.isResubmission || false,
      previousSubmissionId: formData.previousSubmissionId || null,
      validationChecklist: [],
      ...(req.file && { uploadedFile: req.file.filename }),
    });
    res.json({ success: true, message: 'Form submitted successfully', submissionId: record._id });
    invalidateYearsCache(); // new submission may introduce a new academic year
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
      ['Student Email', s.studentEmail || ''], ['Programme', s.programme || ''],
      ['Organization', s.organization], ['Position', s.position],
      ['Duration', s.duration], ['Hours / Week', s.hoursPerWeek || ''],
      ['Academic Year', s.academicYear || ''],
      ['Student Type', s.isCurrent ? 'Current' : 'Past'],
      ['Status', s.status || 'Pending'],
      ['PO Approval', s.teacherApproval || 'pending'],
      ['PO Message', s.teacherMessage || ''],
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
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="submission_${s.studentId}.pdf"`);
    doc.pipe(res);
    doc.fontSize(18).font('Helvetica-Bold').text('Internship Application', { align: 'center' }).moveDown();
    doc.fontSize(11).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' }).moveDown();
    buildPdfBody(doc, s);
    doc.end();
  } catch (err) { res.status(500).json({ error: 'Failed to generate PDF' }); }
});

// ─── PATCH /api/submission/:id  (admin edit) ─────────────────────────────────

router.patch('/submission/:id', async (req, res) => {
  try {
    const { _id, __v, submittedAt, ...fields } = req.body;
    const updated = await Submission.findByIdAndUpdate(
      req.params.id,
      { $set: fields },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: 'Submission not found' });
    res.json({ success: true, submission: { ...updated.toObject(), id: updated._id } });
  } catch (err) {
    console.error('[submissions] Edit error:', err.message);
    res.status(500).json({ error: 'Failed to update submission' });
  }
});

// ─── DELETE /api/submission/:id  (admin delete) ──────────────────────────────

router.delete('/submission/:id', async (req, res) => {
  try {
    const deleted = await Submission.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Submission not found' });
    invalidateYearsCache();
    res.json({ success: true, message: 'Submission deleted successfully' });
  } catch (err) {
    console.error('[submissions] Delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete submission' });
  }
});

// ─── GET /api/export/submissions/zip  (all individual PDFs in a ZIP) ─────────

router.get('/export/submissions/zip', async (req, res) => {
  try {
    const filter = {};
    if (req.query.year)   filter.academicYear = req.query.year;
    if (req.query.status) filter.status = req.query.status;

    const submissions = await Submission.find(filter).sort({ _id: -1 }).lean();
    if (!submissions.length) return res.status(404).json({ error: 'No submissions found' });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="internship-applications.zip"');

    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.on('error', (err) => { if (!res.headersSent) res.status(500).end(); });
    archive.pipe(res);

    for (const s of submissions) {
      await new Promise((resolve) => {
        const doc    = new PDFDocument({ margin: 50 });
        const chunks = [];
        doc.on('data', (c) => chunks.push(c));
        doc.on('end', () => {
          archive.append(Buffer.concat(chunks), {
            name: `${s.studentId}_${(s.studentName || 'student').replace(/\s+/g, '_')}.pdf`,
          });
          resolve();
        });
        doc.fontSize(18).font('Helvetica-Bold').text('Internship Application', { align: 'center' }).moveDown();
        doc.fontSize(11).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' }).moveDown();
        buildPdfBody(doc, s);
        doc.end();
      });
    }

    await archive.finalize();
  } catch (err) {
    console.error('[submissions] ZIP error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'Failed to generate ZIP' });
  }
});

module.exports = router;
