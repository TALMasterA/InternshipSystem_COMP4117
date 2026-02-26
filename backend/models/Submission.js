const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    // Student details
    studentName:        { type: String, required: true, trim: true },
    studentId:          { type: String, required: true, trim: true },
    programme:          { type: String, default: '' },

    // Internship details
    organization:       { type: String, required: true, trim: true },
    website:            { type: String, default: '' },
    position:           { type: String, required: true, trim: true },
    duration:           { type: String, default: '' },
    hoursPerWeek:       { type: String, default: '' },

    // Supervisor details
    supervisorName:     { type: String, default: '' },
    supervisorEmail:    { type: String, default: '' },
    supervisorPhone:    { type: String, default: '' },

    // Description & declarations
    description:        { type: String, default: '' },
    confirmNotStarted:  { type: Boolean, default: false },
    confirmCompliance:  { type: Boolean, default: false },

    // System fields
    validationChecklist:{ type: [String], default: [] },
    status:             { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    teacherApproval:    { type: String, enum: ['approved', 'rejected', null], default: null },
    teacherMessage:     { type: String, default: '' },
    uploadedFile:       { type: String, default: '' },
  },
  { timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' } }
);

module.exports = mongoose.model('Submission', submissionSchema);
