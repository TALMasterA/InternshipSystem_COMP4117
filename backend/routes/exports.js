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

  // Header background with gradient effect
  doc.rect(left, 40, width, 50).fill('#1E3A8A');
  
  // Left accent bar
  doc.rect(left, 40, 4, 50).fill('#3B82F6');
  
  doc.fillColor('#FFFFFF')
    .fontSize(22)
    .font('Helvetica-Bold')
    .text(title, left + 16, 50);
  
  doc.fillColor('#93C5FD')
    .fontSize(9)
    .font('Helvetica')
    .text(`Generated: ${formatDate(new Date())} | Confidential`, left + 16, 82);
  
  doc.y = 102;
}

function drawSummary(doc, submissions) {
  const counts = submissions.reduce((acc, s) => {
    const key = String(s.status || 'Pending');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const startY = doc.y;

  // Summary box background
  doc.rect(left, startY, width, 80).fill('#F0F9FF');
  doc.rect(left, startY, width, 80).lineWidth(1).strokeColor('#0EA5E9').stroke();

  doc.fillColor('#0C4A6E').fontSize(12).font('Helvetica-Bold')
    .text('Summary', left + 12, startY + 8);

  const colWidth = (width - 24) / 4;
  const textY = startY + 28;

  // Summary stats
  const stats = [
    { label: 'Total', value: submissions.length, color: '#6B7280' },
    { label: 'Pending', value: counts.Pending || 0, color: '#F59E0B' },
    { label: 'Approved', value: counts.Approved || 0, color: '#10B981' },
    { label: 'Rejected', value: counts.Rejected || 0, color: '#EF4444' },
  ];

  stats.forEach((stat, idx) => {
    const x = left + 12 + (idx * colWidth);
    doc.fillColor(stat.color).fontSize(16).font('Helvetica-Bold')
      .text(String(stat.value), x, textY);
    doc.fillColor('#6B7280').fontSize(9).font('Helvetica')
      .text(stat.label, x, textY + 18);
  });

  doc.y = startY + 88;
}

function drawDividerLine(doc, y) {
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  doc.moveTo(left, y).lineTo(left + width, y).lineWidth(0.5).strokeColor('#D1D5DB').stroke();
}

function drawPageFooter(doc, pageNum, totalPages) {
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const bottom = doc.page.height - 30;

  drawDividerLine(doc, bottom - 12);
  
  doc.fillColor('#6B7280')
    .fontSize(9)
    .font('Helvetica')
    .text(`Page ${pageNum} of ${totalPages}`, left, bottom, { width: right - left, align: 'center' })
    .text(`Generated: ${formatDate(new Date())}`, left, bottom + 12, { width: right - left, align: 'center' });
}

function ensureCardSpace(doc, requiredHeight) {
  const available = doc.page.height - doc.page.margins.bottom - 40 - doc.y;
  if (available < requiredHeight) doc.addPage();
}

function drawSubmissionCard(doc, submission, index) {
  ensureCardSpace(doc, 110);

  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const startY = doc.y;

  // Top border accent
  doc.rect(left, startY, width, 3).fill('#3B82F6');
  
  // Card background
  doc.roundedRect(left, startY + 3, width, 100, 0).fill('#FAFAFA');
  
  // Card border
  doc.rect(left, startY + 3, width, 100).lineWidth(0.5).strokeColor('#E5E7EB').stroke();

  let textY = startY + 12;
  doc.fillColor('#111827')
    .fontSize(12)
    .font('Helvetica-Bold')
    .text(`${index + 1}. ${submission.studentName || 'Unknown'}`, left + 12, textY, { width: width - 90 });
  
  // Student ID badge
  doc.fontSize(9).font('Helvetica').fillColor('#6B7280')
    .text(`ID: ${submission.studentId || '—'}`, left + width - 70, textY, { width: 60 });

  textY += 18;
  doc.fillColor('#374151').fontSize(10).font('Helvetica');
  doc.text(`Organization: ${submission.organization || '—'}`, left + 12, textY);
  doc.text(`Position: ${submission.position || '—'}`, left + 12, textY + 13);
  
  // Status badge
  const statusColor = submission.status === 'Approved' ? '#10B981' : 
                      submission.status === 'Rejected' ? '#EF4444' : '#F59E0B';
  doc.rect(left + width - 110, textY, 100, 16).fill(statusColor);
  doc.fillColor('white').fontSize(9).font('Helvetica-Bold')
    .text(`✓ ${submission.status || 'Pending'}`, left + width - 108, textY + 2, { width: 96, align: 'center' });

  textY += 26;
  doc.fillColor('#6B7280').fontSize(9).font('Helvetica')
    .text(`Duration: ${submission.duration || 'Not specified'}`, left + 12, textY);
  
  if (submission.teacherMessage) {
    textY += 12;
    doc.fillColor('#6B7280').fontSize(9).font('Helvetica')
      .text(`PO Comment: ${submission.teacherMessage.substring(0, 60)}${submission.teacherMessage.length > 60 ? '...' : ''}`, left + 12, textY, { width: width - 24 });
  }

  doc.y = startY + 110;
  drawDividerLine(doc, startY + 108);
  doc.moveDown(0.3);
}

router.get('/export/applications/pdf', async (req, res) => {
  try {
    const submissions = await Submission.find().select(
      'studentName studentId organization position duration status teacherMessage'
    ).lean();
    
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=internship-applications.pdf');
    
    // Track pages for footer
    let pageNum = 0;
    doc.on('pageAdded', () => { pageNum++; });
    
    doc.pipe(res);
    
    drawReportHeader(doc, 'Internship Applications Report');
    drawDividerLine(doc, doc.y);
    doc.moveDown(0.5);
    
    drawSummary(doc, submissions);
    drawDividerLine(doc, doc.y);
    doc.moveDown(0.5);
    
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#0F172A').text('Application Details');
    doc.moveDown(0.3);
    
    submissions.forEach((s, i) => drawSubmissionCard(doc, s, i));
    
    // Add page footers
    const totalPages = pageNum + 1;
    doc.on('finish', () => {
      // This will be handled by the custom renderer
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
