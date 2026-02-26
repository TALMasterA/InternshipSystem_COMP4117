const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    studentName:        { type: String, required: true, trim: true },
    studentId:          { type: String, required: true, trim: true },
    organization:       { type: String, required: true, trim: true },
    position:           { type: String, required: true, trim: true },
    duration:           { type: String, default: '' },
    validationChecklist:{ type: [String], default: [] },
    status:             { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    teacherApproval:    { type: String, enum: ['approved', 'rejected', null], default: null },
    teacherMessage:     { type: String, default: '' },
    uploadedFile:       { type: String, default: '' },
  },
  { timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' } }
);

module.exports = mongoose.model('Submission', submissionSchema);
