const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema(
  {
    studentName:   { type: String, required: true, trim: true },
    studentId:     { type: String, required: true, trim: true },
    studentEmail:  { type: String, default: '', trim: true, lowercase: true },
    submissionId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true },
    fileName:      { type: String, required: true },
    fileUrl:       { type: String, required: true },
    status:        { type: String, enum: ['Pending Review', 'Approved', 'Rejected'], default: 'Pending Review' },
    reviewMessage: { type: String, default: '' },
  },
  { timestamps: { createdAt: 'uploadedAt', updatedAt: 'updatedAt' } }
);

module.exports = mongoose.model('Contract', contractSchema);
