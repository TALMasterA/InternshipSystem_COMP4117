const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    // Student details
    studentName:        { type: String, required: true, trim: true },
    studentId:          { type: String, required: true, trim: true },
    studentEmail:       { type: String, default: '', trim: true, lowercase: true },
    programme:          { type: String, default: '' },

    // Internship details
    organization:       { type: String, required: true, trim: true },
    website:            { type: String, default: '' },
    position:           { type: String, required: true, trim: true },
    duration:           { type: String, default: '' },
    startDate:          { type: String, default: '' },
    endDate:            { type: String, default: '' },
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
    academicYear:       { type: String, default: '' },   // e.g. "2025-2026"
    isCurrent:          { type: Boolean, default: true }, // current vs past student
    validationChecklist:{ type: [String], default: [] },
    status:             { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
    teacherApproval:    { type: String, enum: ['approved', 'rejected', null], default: null },
    teacherMessage:     { type: String, default: '' },
    uploadedFile:       { type: String, default: '' },
    
    // Reviewer tracking (who approved/rejected Phase 1)
    reviewedBy:         { type: String, default: '' },      // Reviewer's name
    reviewedByEmail:    { type: String, default: '' },      // Reviewer's email
    reviewedByUserId:   { type: String, default: '' },      // Reviewer's 8-digit user ID
    reviewedAt:         { type: Date, default: null },      // When the review was done
    
    // Resubmission tracking
    isResubmission:     { type: Boolean, default: false },
    previousSubmissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', default: null },
    submissionVersion:  { type: Number, default: 1 },

    // Phase 2: Agreement/Contract
    phase2Status:       { type: String, enum: ['Not Started', 'Submitted', 'Approved', 'Rejected'], default: 'Not Started' },
    phase2UploadedFile: { type: String, default: '' },     // PDF filename
    phase2SubmittedAt:  { type: Date, default: null },
    phase2Message:      { type: String, default: '' },     // PO/Admin feedback
    
    // Reviewer tracking (who approved/rejected Phase 2)
    phase2ReviewedBy:       { type: String, default: '' },
    phase2ReviewedByEmail:  { type: String, default: '' },
    phase2ReviewedByUserId: { type: String, default: '' },
    phase2ReviewedAt:       { type: Date, default: null },
  },
  { timestamps: { createdAt: 'submittedAt', updatedAt: 'updatedAt' } }
);

// ─── Indexes for fast Cosmos DB / MongoDB queries ────────────────────────────
// Individual indexes for the most-used filter fields
submissionSchema.index({ studentEmail: 1 });
submissionSchema.index({ status: 1 });
submissionSchema.index({ academicYear: 1 });
submissionSchema.index({ isCurrent: 1 });
// Compound index covers the PO dashboard's common query: status + year + sort
submissionSchema.index({ academicYear: 1, status: 1, _id: -1 });
// Compound index covers the student dashboard query: email + sort
submissionSchema.index({ studentEmail: 1, _id: -1 });

module.exports = mongoose.model('Submission', submissionSchema);
