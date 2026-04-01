/**
 * Export Routes
 */

const express     = require('express');
const PDFDocument = require('pdfkit');
const Submission  = require('../models/Submission.js');

const router = express.Router();

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue);
  return date.toLocaleDateString();
}

function drawReportHeader(doc, title) {
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  doc.rect(left, 40, width, 52).fill('#F1F5F9');
  doc.fillColor('#0F172A')
    .fontSize(18)
    .font('Helvetica-Bold')
    .text(title, left + 12, 54);
  doc.fillColor('#475569')
    .fontSize(10)
    .font('Helvetica')
    .text(`Generated on: ${formatDate(new Date())}`, left + 12, 74);
  doc.y = 108;
}

function drawSummary(doc, submissions) {
  const counts = submissions.reduce((acc, s) => {
    const key = String(s.status || 'Pending');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  doc.fontSize(13).font('Helvetica-Bold').fillColor('#0F172A').text('Summary');
  doc.moveDown(0.4);
  doc.fontSize(11).font('Helvetica').fillColor('#1F2937')
    .text(`Total submissions: ${submissions.length}`)
    .text(`Pending: ${counts.Pending || 0}`)
    .text(`Approved: ${counts.Approved || 0}`)
    .text(`Rejected: ${counts.Rejected || 0}`);
  doc.moveDown(0.8);
}

function ensureCardSpace(doc, requiredHeight) {
  const available = doc.page.height - doc.page.margins.bottom - doc.y;
  if (available < requiredHeight) doc.addPage();
}

function drawSubmissionCard(doc, submission, index) {
  ensureCardSpace(doc, 100);

  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const startY = doc.y;

  doc.roundedRect(left, startY, width, 88, 4).fill('#FAFAFA');

  let textY = startY + 10;
  doc.fillColor('#111827')
    .fontSize(11.5)
    .font('Helvetica-Bold')
    .text(`${index + 1}. ${submission.studentName || 'Unknown'} (${submission.studentId || '—'})`, left + 12, textY, { width: width - 24 });

  textY += 20;
  doc.fillColor('#334155')
    .fontSize(10)
    .font('Helvetica')
    .text(`Organization: ${submission.organization || '—'}`, left + 12, textY)
    .text(`Position: ${submission.position || '—'}`, left + 12, textY + 14)
    .text(`Duration: ${submission.duration || 'Not specified'}`, left + 12, textY + 28)
    .text(`Status: ${submission.status || 'Pending'}`, left + 12, textY + 42);

  if (submission.teacherMessage) {
    doc.text(`PO Comment: ${submission.teacherMessage}`, left + width / 2, textY, {
      width: width / 2 - 16,
      ellipsis: true,
      height: 56,
    });
  }

  doc.y = startY + 96;
}

router.get('/export/applications/pdf', async (req, res) => {
  try {
    const submissions = await Submission.find().select(
      'studentName studentId organization position duration status teacherMessage'
    ).lean();
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.pdf');
    doc.pipe(res);
    drawReportHeader(doc, 'Internship Applications Report');
    drawSummary(doc, submissions);
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#0F172A').text('Application Details');
    doc.moveDown(0.5);
    submissions.forEach((s, i) => drawSubmissionCard(doc, s, i));
    doc.end();
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

router.get('/export/applications/csv', async (req, res) => {
  try {
    const submissions = await Submission.find().select(
      'studentName studentId organization position duration status teacherApproval teacherMessage submittedAt'
    ).lean();
    const headers = ['ID','Student Name','Student ID','Organization','Position','Duration','Status','PO Approval','PO Message','Submitted At'];
    const rows = submissions.map((s) =>
      [s._id,s.studentName,s.studentId,s.organization,s.position,s.duration,s.status,
       s.teacherApproval||'',s.teacherMessage||'',s.submittedAt||'']
      .map((v) => `"${String(v).replace(/"/g,'""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.csv');
    res.write('\uFEFF');
    res.end(csv);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate CSV' });
  }
});

module.exports = router;
