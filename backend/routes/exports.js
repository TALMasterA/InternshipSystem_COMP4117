/**
 * Export Routes
 */

const express     = require('express');
const PDFDocument = require('pdfkit');
const Submission  = require('../models/Submission.js');

const router = express.Router();

router.get('/export/applications/pdf', async (req, res) => {
  try {
    const submissions = await Submission.find().select(
      'studentName studentId organization position duration status teacherMessage'
    ).lean();
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.pdf');
    doc.pipe(res);
    doc.fontSize(20).font('Helvetica-Bold').text('Internship Applications Report', { align: 'center' }).moveDown();
    doc.fontSize(12).font('Helvetica').text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center' }).moveDown(2);
    const counts = submissions.reduce((acc, s) => { acc[s.status] = (acc[s.status] || 0) + 1; return acc; }, {});
    doc.fontSize(14).font('Helvetica-Bold').text('Summary').moveDown();
    doc.fontSize(12).font('Helvetica')
      .text(`Total: ${submissions.length}`)
      .text(`Pending: ${counts.Pending || 0}`)
      .text(`Approved: ${counts.Approved || 0}`)
      .text(`Rejected: ${counts.Rejected || 0}`);
    doc.moveDown(2);
    doc.fontSize(14).font('Helvetica-Bold').text('Application Details').moveDown();
    submissions.forEach((s, i) => {
      if (i > 0) doc.moveDown();
      doc.fontSize(12).font('Helvetica-Bold').text(`${i + 1}. ${s.studentName} (${s.studentId})`);
      doc.fontSize(11).font('Helvetica')
        .text(`Organization: ${s.organization}`)
        .text(`Position: ${s.position}`)
        .text(`Duration: ${s.duration || 'Not specified'}`)
        .text(`Status: ${s.status}`);
      if (s.teacherMessage) doc.text(`PO Comment: ${s.teacherMessage}`);
      if (doc.y > 700) doc.addPage();
    });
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
