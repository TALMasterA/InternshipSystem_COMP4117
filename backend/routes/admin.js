/**
 * Admin Routes
 *
 * POST /api/admin/import-students   – import students from Excel (.xlsx)
 * POST /api/admin/send-email        – send notification email to a student (Azure Communication Services or SMTP)
 * GET  /api/admin/stats             – quick stats for admin dashboard
 * GET  /api/admin/email-config      – check email configuration status (ACS or SMTP)
 */

const express    = require('express');
const multer     = require('multer');
const XLSX       = require('xlsx');
const Submission = require('../models/Submission.js');
const User       = require('../models/User.js');
const { getEmailConfig, sendEmail } = require('../utils/email.js');

const router  = express.Router();
const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ─── Helper: current academic year ───────────────────────────────────────────

function currentAcademicYear() {
  const now = new Date();
  const y   = now.getFullYear();
  return now.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

// ─── POST /api/admin/import-students  ────────────────────────────────────────
// Expected Excel columns (case-insensitive):
//   studentName | studentId | studentEmail | programme | organization | position
//   duration | hoursPerWeek | supervisorName | supervisorEmail | description | academicYear

router.post('/admin/import-students', memUpload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheet    = workbook.Sheets[workbook.SheetNames[0]];
    const rows     = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    if (!rows.length) return res.status(400).json({ error: 'Excel file is empty' });

    const normalize = (obj) => {
      const out = {};
      for (const [k, v] of Object.entries(obj)) out[k.trim().toLowerCase().replace(/\s+/g, '')] = v;
      return out;
    };

    const results    = { inserted: 0, skipped: 0, errors: [] };
    const academicYear = req.body.academicYear || currentAcademicYear();

    for (const rawRow of rows) {
      const row = normalize(rawRow);
      const studentId   = String(row.studentid   || row['student id']   || '').trim();
      const studentName = String(row.studentname  || row['student name'] || '').trim();
      const organization= String(row.organization || '').trim();
      const position    = String(row.position     || '').trim();

      if (!studentId || !studentName || !organization || !position) {
        results.errors.push({ row: rawRow, reason: 'Missing required fields (studentId, studentName, organization, position)' });
        continue;
      }

      // Skip if already imported (same studentId + academicYear)
      const exists = await Submission.findOne({ studentId, academicYear });
      if (exists) { results.skipped++; continue; }

      await Submission.create({
        studentName,
        studentId,
        studentEmail: (row.studentemail || row['student email'] || '').toLowerCase().trim(),
        programme:    row.programme || '',
        organization,
        position,
        duration:          row.duration || '',
        hoursPerWeek:      String(row.hoursperweek || row['hours per week'] || ''),
        supervisorName:    row.supervisorname  || row['supervisor name']  || '',
        supervisorEmail:   row.supervisoremail || row['supervisor email'] || '',
        description:       row.description || '',
        academicYear,
        isCurrent:         true,
        status:            'Pending',
        validationChecklist: [],
      });
      results.inserted++;
    }

    res.json({ success: true, ...results, total: rows.length });
  } catch (err) {
    console.error('[admin] Import error:', err.message);
    res.status(500).json({ error: 'Failed to import students: ' + err.message });
  }
});

// ─── POST /api/admin/send-email ───────────────────────────────────────────────
// Body: { to, subject, body }
// Uses the shared sendEmail() utility which supports Azure Communication Services and SMTP.

router.post('/admin/send-email', async (req, res) => {
  const { to, subject, body } = req.body;
  if (!to || !subject || !body)
    return res.status(400).json({ error: 'to, subject, and body are required' });

  const config = getEmailConfig();
  if (!config.configured)
    return res.status(503).json({ error: 'Email not configured. Set AZURE_COMMUNICATION_CONNECTION_STRING + AZURE_EMAIL_SENDER, or SMTP_HOST + SMTP_USER + SMTP_PASS in .env' });

  try {
    await sendEmail({ to, subject, text: body });
    res.json({ success: true, message: `Email sent to ${to}` });
  } catch (err) {
    console.error('[admin] Email error:', err.message);
    res.status(500).json({ error: 'Failed to send email: ' + err.message });
  }
});

// ─── GET /api/admin/stats ─────────────────────────────────────────────────────

router.get('/admin/stats', async (req, res) => {
  try {
    // Single aggregation pipeline replaces 6 separate countDocuments round-trips
    const [agg, userCount, years] = await Promise.all([
      Submission.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      User.countDocuments(),
      Submission.distinct('academicYear'),
    ]);

    const counts = { Pending: 0, Approved: 0, Rejected: 0, total: 0 };
    for (const row of agg) {
      if (row._id in counts) counts[row._id] = row.count;
      counts.total += row.count;
    }

    res.json({
      total:    counts.total,
      pending:  counts.Pending,
      approved: counts.Approved,
      rejected: counts.Rejected,
      users:    userCount,
      years:    years.filter(Boolean).sort().reverse(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ─── GET /api/admin/email-config ──────────────────────────────────────────────
// Returns current email configuration status (without exposing secrets)

router.get('/admin/email-config', (req, res) => {
  const config = getEmailConfig();
  res.json({
    configured: config.configured,
    provider: config.provider,
    host: config.host || null,
    port: config.port || null,
    user: config.user || null,
    from: config.from,
    acsEndpoint: config.acsEndpoint || null,
    message: config.configured 
      ? `Emails will be sent via ${config.provider} from: ${config.from}` 
      : 'Email not configured. Set AZURE_COMMUNICATION_CONNECTION_STRING + AZURE_EMAIL_SENDER, or SMTP_HOST + SMTP_USER + SMTP_PASS in backend/.env',
  });
});

module.exports = router;
