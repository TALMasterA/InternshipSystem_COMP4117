const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true },
    studentId:   { type: String, required: true, trim: true },
    fileName:    { type: String, required: true },
    fileUrl:     { type: String, required: true },
    status:      { type: String, enum: ['Pending Review', 'Approved', 'Rejected'], default: 'Pending Review' },
  },
  { timestamps: { createdAt: 'uploadedAt', updatedAt: 'updatedAt' } }
);

module.exports = mongoose.model('Contract', contractSchema);
