/**
 * Export Routes
 * GET /api/export/applications/pdf
 * GET /api/export/applications/csv
 */

const express = require('express');
const PDFDocument = require('pdfkit');
const store = require('../data/store.js');

const router = express.Router();

// ─── Bulk PDF export ─────────────────────────────────────────────────────────

router.get('/export/applications/pdf', (req, res) => {
  try {
    const submissions = store.getAll();
    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.pdf');
    doc.pipe(res);

    doc.fontSize(20).font('Helvetica-Bold').text('Internship Applications Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).font('Helvetica').text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown(2);

    // Summary counts
    const counts = submissions.reduce((acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    }, {});

    doc.fontSize(14).font('Helvetica-Bold').text('Summary');
    doc.moveDown();
    doc.fontSize(12).font('Helvetica')
      .text(`Total: ${submissions.length}`)
      .text(`Pending: ${counts.Pending || 0}`)
      .text(`Approved: ${counts.Approved || 0}`)
      .text(`Rejected: ${counts.Rejected || 0}`);
    doc.moveDown(2);

    // Detail per submission
    doc.fontSize(14).font('Helvetica-Bold').text('Application Details');
    doc.moveDown();

    submissions.forEach((s, i) => {
      if (i > 0) doc.moveDown();
      doc.fontSize(12).font('Helvetica-Bold').text(`${i + 1}. ${s.studentName} (${s.studentId})`);
      doc.fontSize(11).font('Helvetica')
        .text(`Organization: ${s.organization}`)
        .text(`Position: ${s.position}`)
        .text(`Duration: ${s.duration || 'Not specified'}`)
        .text(`Status: ${s.status}`)
        .text(`Submitted: ${s.submittedAt || 'N/A'}`);
      if (s.teacherMessage) doc.text(`PO Comment: ${s.teacherMessage}`);
      if (doc.y > 700) doc.addPage();
    });

    doc.end();
  } catch (err) {
    console.error('[exports] PDF error:', err.message);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// ─── Bulk CSV export ─────────────────────────────────────────────────────────

router.get('/export/applications/csv', (req, res) => {
  try {
    const submissions = store.getAll();

    const headers = ['ID', 'Student Name', 'Student ID', 'Organization', 'Position', 'Duration', 'Status', 'PO Approval', 'PO Message', 'Submitted At'];

    const rows = submissions.map((s) => [
      s.id,
      s.studentName,
      s.studentId,
      s.organization,
      s.position,
      s.duration,
      s.status,
      s.teacherApproval || '',
      s.teacherMessage || '',
      s.submittedAt || '',
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));

    const csv = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.csv');
    res.write('\uFEFF'); // BOM for Excel
    res.end(csv);
  } catch (err) {
    console.error('[exports] CSV error:', err.message);
    res.status(500).json({ error: 'Failed to generate CSV' });
  }
});

module.exports = router;
