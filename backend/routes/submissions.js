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
const path        = require('path');
const fs          = require('fs');
const PDFDocument = require('pdfkit');
const JSZip       = require('jszip');
const { upload }  = require('../middleware/upload.js');
const Submission  = require('../models/Submission.js');
const { createBlob, generateBlobSasUri, resolveStorageConnectionString } = require('../utils/azure-blob.js');
const { sendEmail, notifyAllPOsOfSubmission, sendPhase1ReviewNotification, notifyAllPOsOfPhase2Submission, sendPhase2ReviewNotification } = require('../utils/email.js');
const User = require('../models/User.js');

const router = express.Router();

const AZURE_UPLOAD_REQUIRED_MESSAGE = 'Azure Blob storage is required for document uploads. Please configure AZURE_STORAGE_CONNECTION_STRING in Azure Web App Application Settings. Check /api/health for diagnostics.';
const AZURE_LEGACY_FILE_MESSAGE = 'Stored document is not accessible because it is not in Azure Blob storage. Please ask the student to re-submit.';

function createStorageError(message, statusCode = 503) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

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

function isAzureFileRef(fileRef) {
  return typeof fileRef === 'string' && fileRef.startsWith('azure:');
}

function getAzureBlobName(fileRef) {
  return isAzureFileRef(fileRef) ? fileRef.slice('azure:'.length) : null;
}

function makeAzureFileRef(blobName) {
  return `azure:${blobName}`;
}

async function persistUploadedFile(file) {
  if (!file) return '';

  if (!resolveStorageConnectionString()) {
    throw createStorageError(AZURE_UPLOAD_REQUIRED_MESSAGE, 503);
  }

  try {
    const fileBuffer = fs.readFileSync(file.path);
    const blob = await createBlob(file.originalname || file.filename, fileBuffer);
    return makeAzureFileRef(blob.blobName);
  } catch (err) {
    console.error('[submissions] Azure upload failed:', err.message);
    throw createStorageError('Failed to upload document to Azure Blob storage.', 503);
  }
}

function openStoredFile(storedFileRef) {
  if (!storedFileRef) {
    return { kind: 'none', value: '' };
  }

  const blobName = getAzureBlobName(storedFileRef);
  if (blobName) {
    return { kind: 'azure', value: blobName };
  }

  return { kind: 'unsupported', value: storedFileRef };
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
    
    // Keyword search across multiple fields
    if (req.query.search) {
      const q = req.query.search.trim();
      if (q) {
        const regex = { $regex: q, $options: 'i' };
        filter.$or = [
          { studentName: regex },
          { studentId: regex },
          { studentEmail: regex },
          { organization: regex },
          { position: regex },
          { programme: regex },
          { supervisorName: regex },
        ];
      }
    }
    
    // Phase 2 filtering
    if (req.query.phase2 === 'true') {
      // Show submissions that have Phase 2 data (not "Not Started")
      filter.phase2Status = { $nin: ['Not Started', null] };
    }
    if (req.query.phase2Status) {
      filter.phase2Status = req.query.phase2Status.charAt(0).toUpperCase() + req.query.phase2Status.slice(1);
    }

    const [total, list] = await Promise.all([
      Submission.countDocuments(filter),
      Submission.find(filter).sort({ _id: -1 }).skip(skip).limit(limit).lean(),
    ]);

    res.json({
      data: list.map((s) => ({
        id: s._id, 
        student: s.studentName, 
        studentId: s.studentId,
        studentEmail: s.studentEmail, 
        programme: s.programme,
        organization: s.organization,
        position: s.position,
        duration: s.duration,
        hoursPerWeek: s.hoursPerWeek,
        supervisorName: s.supervisorName,
        supervisorEmail: s.supervisorEmail,
        startDate: s.startDate,
        endDate: s.endDate,
        status: s.status,
        teacherApproval: s.teacherApproval,
        teacherMessage: s.teacherMessage,
        reviewedBy: s.reviewedBy,
        reviewedByEmail: s.reviewedByEmail,
        reviewedByUserId: s.reviewedByUserId,
        reviewedAt: s.reviewedAt,
        phase2Status: s.phase2Status,
        phase2SubmittedAt: s.phase2SubmittedAt,
        phase2UploadedFile: s.phase2UploadedFile,
        phase2Message: s.phase2Message,
        phase2ReviewedBy: s.phase2ReviewedBy,
        phase2ReviewedByEmail: s.phase2ReviewedByEmail,
        phase2ReviewedByUserId: s.phase2ReviewedByUserId,
        phase2ReviewedAt: s.phase2ReviewedAt,
        academicYear: s.academicYear, 
        isCurrent: s.isCurrent,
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
    const storedFileRef = req.file ? await persistUploadedFile(req.file) : '';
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
      ...(storedFileRef && { uploadedFile: storedFileRef }),
    });
    
    // Log submission info for debugging
    console.log(`[submissions] New ${record.isResubmission ? 'RESUBMISSION' : 'submission'} created:`, {
      id: record._id,
      studentName: record.studentName,
      studentId: record.studentId,
      organization: record.organization,
      isResubmission: record.isResubmission,
    });
    
    // Send notification emails to all PO/admin users (non-blocking)
    notifyAllPOsOfSubmission({
      studentName: record.studentName,
      studentId: record.studentId,
      organization: record.organization,
      position: record.position,
      isResubmission: record.isResubmission,
    }, User).then(result => {
      console.log(`[submissions] PO notification result for ${record.isResubmission ? 'resubmission' : 'submission'}:`, result);
    }).catch(err => {
      console.error('[submissions] Failed to send PO notifications:', err.message);
    });

    res.json({ success: true, message: 'Form submitted successfully', submissionId: record._id });
    invalidateYearsCache(); // new submission may introduce a new academic year
  } catch (err) {
    console.error('[submissions] Submit error:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message || 'Failed to submit form' });
  }
});

router.post('/submission/:id/approval', async (req, res) => {
  try {
    const { approval, message, reviewerName, reviewerEmail, reviewerUserId } = req.body;
    const validValues = ['approved', 'rejected', 'pending'];
    if (approval && !validValues.includes(approval)) {
      return res.status(400).json({ error: 'Invalid approval value' });
    }
    const statusMap = { approved: 'Approved', rejected: 'Rejected', pending: 'Pending' };
    
    // Build update object with reviewer tracking
    const updateData = {
      teacherApproval: approval === 'pending' ? null : approval,
      teacherMessage: message || '',
      status: statusMap[approval] || 'Pending',
    };
    
    // Only save reviewer info when approving or rejecting (not when resetting to pending)
    if (approval === 'approved' || approval === 'rejected') {
      updateData.reviewedBy = reviewerName || '';
      updateData.reviewedByEmail = reviewerEmail || '';
      updateData.reviewedByUserId = reviewerUserId || '';
      updateData.reviewedAt = new Date();
    } else if (approval === 'pending') {
      // Clear reviewer info when resetting to pending
      updateData.reviewedBy = '';
      updateData.reviewedByEmail = '';
      updateData.reviewedByUserId = '';
      updateData.reviewedAt = null;
    }
    
    const updated = await Submission.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).lean();

    if (!updated) return res.status(404).json({ error: 'Submission not found' });

    // Send notification email to student for approval/rejection (non-blocking)
    // Use the stored reviewer name from the database
    if (updated.studentEmail && (approval === 'approved' || approval === 'rejected')) {
      sendPhase1ReviewNotification({
        studentEmail: updated.studentEmail,
        studentName: updated.studentName,
        studentId: updated.studentId,
        organization: updated.organization,
        status: statusMap[approval],
        feedback: message || '',
        reviewerName: updated.reviewedBy || '',
      }).catch(err => {
        console.error(`[submissions] Failed to send review notification to ${updated.studentEmail}:`, err.message);
      });
    }

    res.json({ success: true, submission: { ...updated, id: updated._id } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save approval' });
  }
});

// ─── Phase 2: Submit Agreement/Contract ─────────────────────────────────────
router.post('/submission-phase2', upload.single('file'), async (req, res) => {
  try {
    const { submissionId } = req.body;
    if (!submissionId) {
      return res.status(400).json({ error: 'Submission ID is required' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const storedFileRef = await persistUploadedFile(req.file);

    // Update the submission with phase 2 file details
    const submission = await Submission.findByIdAndUpdate(
      submissionId,
      {
        phase2Status: 'Submitted',
        phase2UploadedFile: storedFileRef,
        phase2SubmittedAt: new Date(),
      },
      { new: true }
    );

    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    // Send notification emails to all PO/admin users (non-blocking)
    notifyAllPOsOfPhase2Submission({
      studentName: submission.studentName,
      studentId: submission.studentId,
      organization: submission.organization,
    }, User).then(result => {
      console.log('[submissions] Phase 2 PO notification result:', result);
    }).catch(err => {
      console.error('[submissions] Failed to send Phase 2 PO notifications:', err.message);
    });

    res.json({ success: true, message: 'Phase 2 agreement submitted for review' });
  } catch (err) {
    console.error('[phase2] Submit error:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message || 'Failed to submit agreement' });
  }
});

// ─── Phase 2: Admin/PO Review Phase 2 Agreement ─────────────────────────────
router.post('/submission/:id/phase2-approval', async (req, res) => {
  try {
    const { approval, message, reviewerName, reviewerEmail, reviewerUserId } = req.body;
    const validValues = ['approved', 'rejected'];
    if (!approval || !validValues.includes(approval)) {
      return res.status(400).json({ error: 'Invalid approval value (must be "approved" or "rejected")' });
    }

    const statusMap = { approved: 'Approved', rejected: 'Rejected' };
    const updated = await Submission.findByIdAndUpdate(
      req.params.id,
      {
        phase2Status: statusMap[approval],
        phase2Message: message || '',
        phase2ReviewedBy: reviewerName || '',
        phase2ReviewedByEmail: reviewerEmail || '',
        phase2ReviewedByUserId: reviewerUserId || '',
        phase2ReviewedAt: new Date(),
      },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    // Send notification email to student for approval/rejection (non-blocking)
    if (updated.studentEmail && (approval === 'approved' || approval === 'rejected')) {
      sendPhase2ReviewNotification({
        studentEmail: updated.studentEmail,
        studentName: updated.studentName,
        studentId: updated.studentId,
        organization: updated.organization,
        status: statusMap[approval],
        feedback: message || '',
        reviewerName: updated.phase2ReviewedBy || '',
      }).catch(err => {
        console.error(`[phase2] Failed to send review notification to ${updated.studentEmail}:`, err.message);
      });
    }

    res.json({ success: true, submission: { ...updated, id: updated._id } });
  } catch (err) {
    console.error('[phase2] Approval error:', err.message);
    res.status(500).json({ error: 'Failed to save phase 2 approval' });
  }
});

// ─── Phase 2: Download Agreement as PDF ──────────────────────────────────────
router.get('/submission/:id/download/phase2-pdf', async (req, res) => {
  try {
    const s = await Submission.findById(req.params.id).lean();
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    if (!s.phase2UploadedFile) return res.status(404).json({ error: 'No Phase 2 agreement uploaded' });

    const resolved = openStoredFile(s.phase2UploadedFile);
    if (resolved.kind === 'azure') {
      return res.redirect(generateBlobSasUri(resolved.value));
    }
    if (resolved.kind === 'unsupported') {
      return res.status(503).json({ error: AZURE_LEGACY_FILE_MESSAGE });
    }
    return res.status(404).json({ error: 'Agreement file not found' });
  } catch (err) {
    console.error('[phase2] PDF download error:', err.message);
    res.status(500).json({ error: 'Failed to download Phase 2 agreement' });
  }
});

// ─── Phase 1: Download Supporting Document ──────────────────────────────────
router.get('/submission/:id/download/supporting-file', async (req, res) => {
  try {
    const s = await Submission.findById(req.params.id).lean();
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    if (!s.uploadedFile) return res.status(404).json({ error: 'No supporting file uploaded' });

    const resolved = openStoredFile(s.uploadedFile);
    if (resolved.kind === 'azure') {
      return res.redirect(generateBlobSasUri(resolved.value));
    }
    if (resolved.kind === 'unsupported') {
      return res.status(503).json({ error: AZURE_LEGACY_FILE_MESSAGE });
    }
    return res.status(404).json({ error: 'Supporting file not found' });
  } catch (err) {
    console.error('[submissions] Supporting file download error:', err.message);
    res.status(500).json({ error: 'Failed to download supporting file' });
  }
});

// ─── Phase 2: Download Summary as CSV ────────────────────────────────────────
router.get('/submission/:id/download/phase2-csv', async (req, res) => {
  try {
    const s = await Submission.findById(req.params.id).lean();
    if (!s) return res.status(404).json({ error: 'Submission not found' });
    
    const rows = [
      ['Student Name', s.studentName], 
      ['Student ID', s.studentId],
      ['Organization', s.organization], 
      ['Position', s.position],
      ['Phase 1 Status', s.status || 'Pending'],
      ['Phase 2 Status', s.phase2Status || 'Not Started'],
      ['Phase 2 Submitted', s.phase2SubmittedAt ? new Date(s.phase2SubmittedAt).toLocaleDateString() : ''],
      ['Phase 2 Agreement File', s.phase2UploadedFile || 'Not uploaded'],
      ['Phase 2 PO Feedback', s.phase2Message || ''],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="phase2_submission_${s.studentId}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('[phase2] CSV download error:', err.message);
    res.status(500).json({ error: 'Failed to generate Phase 2 CSV' });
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

    const zip = new JSZip();

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="internship-applications.zip"');

    for (const s of submissions) {
      const pdfBuffer = await new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 });
        const chunks = [];

        doc.on('data', (c) => chunks.push(c));
        doc.on('error', reject);
        doc.on('end', () => resolve(Buffer.concat(chunks)));

        doc.fontSize(18).font('Helvetica-Bold').text('Internship Application', { align: 'center' }).moveDown();
        doc.fontSize(11).font('Helvetica').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' }).moveDown();
        buildPdfBody(doc, s);
        doc.end();
      });

      const safeName = String(s.studentName || 'student').replace(/[^a-zA-Z0-9_-]+/g, '_');
      const safeId = String(s.studentId || 'unknown').replace(/[^a-zA-Z0-9_-]+/g, '_');
      zip.file(`${safeId}_${safeName}.pdf`, pdfBuffer);
    }

    const zipBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    res.end(zipBuffer);
  } catch (err) {
    console.error('[submissions] ZIP error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: 'Failed to generate ZIP' });
  }
});

module.exports = router;
