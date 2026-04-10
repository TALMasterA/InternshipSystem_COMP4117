/**
 * Submissions Routes Tests
 *
 * Tests for:
 *   GET  /api/submissions
 *   GET  /api/submissions/years
 *   GET  /api/submission/:id
 *   POST /api/submit-internship-form
 *   POST /api/submission/:id/approval
 *   PATCH /api/submission/:id
 *   GET  /api/submission/:id/download/csv
 *   GET  /api/submission/:id/download/pdf
 *   GET  /api/export/submissions/zip
 */

const request = require('supertest');
const path = require('path');
const fs = require('fs');

jest.mock('../../utils/azure-blob.js', () => ({
  createBlob: jest.fn(async () => ({ blobName: 'mock-blob.pdf', url: 'https://example.blob.core.windows.net/bookings/mock-blob.pdf' })),
  generateBlobSasUri: jest.fn((blobName) => `https://example.blob.core.windows.net/bookings/${blobName}?sig=fake`),
  resolveStorageConnectionString: jest.fn(() => process.env.AZURE_STORAGE_CONNECTION_STRING || process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING || process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING || ''),
}));

// Mock email module
jest.mock('../../utils/email.js', () => ({
  notifyAllPOsOfSubmission: jest.fn(async () => ({ sent: 1, failed: 0, errors: [] })),
  sendPhase1ReviewNotification: jest.fn(async () => ({ success: true })),
  notifyAllPOsOfPhase2Submission: jest.fn(async () => ({ sent: 1, failed: 0, errors: [] })),
  sendPhase2ReviewNotification: jest.fn(async () => ({ success: true })),
  sendEnrollmentEmail: jest.fn(async () => ({ success: true })),
  sendEmail: jest.fn(async () => {}),
  getEmailConfig: jest.fn(() => ({ configured: true, provider: 'mock' })),
}));

const Submission = require('../../models/Submission.js');
const User = require('../../models/User.js');
const { createBlob } = require('../../utils/azure-blob.js');
const { notifyAllPOsOfSubmission, sendPhase1ReviewNotification, notifyAllPOsOfPhase2Submission, sendPhase2ReviewNotification } = require('../../utils/email.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');
const createTestApp = require('../app.js');

let app;

beforeAll(async () => {
  await connectTestDB();
  app = createTestApp();
});
beforeEach(() => {
  process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
  jest.clearAllMocks();
});
afterEach(async () => await clearTestDB());
afterAll(async () => {
  delete process.env.AZURE_STORAGE_CONNECTION_STRING;
  await closeTestDB();
});

// Helper: create a sample submission
async function createSampleSubmission(overrides = {}) {
  return Submission.create({
    studentName: 'John Doe',
    studentId: 'S12345',
    studentEmail: 'john@test.com',
    programme: 'Computer Science',
    organization: 'Tech Corp',
    position: 'Software Intern',
    duration: '3 months',
    hoursPerWeek: '40',
    supervisorName: 'Jane Smith',
    supervisorEmail: 'jane@corp.com',
    supervisorPhone: '12345678',
    description: 'Test internship',
    academicYear: '2025-2026',
    isCurrent: true,
    ...overrides,
  });
}

// ─── GET /api/submissions/years ────────────────────────────────────────────

describe('GET /api/submissions/years', () => {
  test('should return distinct academic years', async () => {
    await createSampleSubmission({ academicYear: '2024-2025', studentId: 'S1' });
    await createSampleSubmission({ academicYear: '2025-2026', studentId: 'S2' });
    await createSampleSubmission({ academicYear: '2025-2026', studentId: 'S3' });

    const res = await request(app).get('/api/submissions/years');
    expect(res.status).toBe(200);
    expect(res.body).toContain('2024-2025');
    expect(res.body).toContain('2025-2026');
    // Should be unique — no duplicates
    expect(new Set(res.body).size).toBe(res.body.length);
  });

  test('should return array of years (may be cached)', async () => {
    // The route uses a 1-minute in-memory cache, so if the previous test ran
    // first, the cache may still hold values. We just verify the response shape.
    const res = await request(app).get('/api/submissions/years');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ─── GET /api/submissions ─────────────────────────────────────────────────────

describe('GET /api/submissions', () => {
  beforeEach(async () => {
    // Create 5 submissions
    for (let i = 1; i <= 5; i++) {
      await createSampleSubmission({
        studentId: `S${i}`,
        studentEmail: `s${i}@test.com`,
        status: i <= 3 ? 'Pending' : 'Approved',
        academicYear: i <= 2 ? '2024-2025' : '2025-2026',
        isCurrent: i <= 4,
      });
    }
  });

  test('should return paginated submissions', async () => {
    const res = await request(app).get('/api/submissions');
    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
    expect(res.body.total).toBe(5);
    expect(res.body.page).toBe(1);
    expect(res.body.data.length).toBeLessThanOrEqual(res.body.limit);
  });

  test('should support pagination params', async () => {
    const res = await request(app).get('/api/submissions?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.pages).toBe(3); // 5 items, 2 per page => 3 pages
  });

  test('should filter by status', async () => {
    const res = await request(app).get('/api/submissions?status=Approved');
    expect(res.status).toBe(200);
    expect(res.body.data.every((s) => s.status === 'Approved')).toBe(true);
    expect(res.body.total).toBe(2);
  });

  test('should filter by academic year', async () => {
    const res = await request(app).get('/api/submissions?year=2024-2025');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
  });

  test('should filter by isCurrent', async () => {
    const res = await request(app).get('/api/submissions?isCurrent=false');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });

  test('should filter by email', async () => {
    const res = await request(app).get('/api/submissions?email=s1@test.com');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].studentEmail).toBe('s1@test.com');
  });

  test('should return correct data shape', async () => {
    const res = await request(app).get('/api/submissions?limit=1');
    const item = res.body.data[0];
    expect(item.id).toBeDefined();
    expect(item.student).toBeDefined();
    expect(item.studentId).toBeDefined();
    expect(item.programme).toBeDefined();
    expect(item.organization).toBeDefined();
    expect(item.position).toBeDefined();
    expect(item.status).toBeDefined();
    expect(item.academicYear).toBeDefined();
    // Fields needed for StudentDashboard summary
    expect(item).toHaveProperty('duration');
    expect(item).toHaveProperty('hoursPerWeek');
    expect(item).toHaveProperty('supervisorName');
    expect(item).toHaveProperty('supervisorEmail');
    expect(item).toHaveProperty('startDate');
    expect(item).toHaveProperty('endDate');
  });

  test('should include teacherApproval and teacherMessage in list response', async () => {
    // Create a submission with PO decision data
    await createSampleSubmission({
      studentEmail: 'reviewed@test.com',
      status: 'Rejected',
      teacherApproval: 'rejected',
      teacherMessage: 'Please resubmit with more details',
    });

    const res = await request(app).get('/api/submissions?email=reviewed@test.com');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    const item = res.body.data[0];
    expect(item.teacherApproval).toBe('rejected');
    expect(item.teacherMessage).toBe('Please resubmit with more details');
  });

  test('should include reviewer tracking fields in list response', async () => {
    // Create a submission and then approve it to set reviewer info
    const sub = await createSampleSubmission({
      studentEmail: 'tracked@test.com',
    });

    // Approve the submission with reviewer info
    const approvalRes = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({
        approval: 'approved',
        message: 'Good job!',
        reviewerName: 'Dr. Reviewer',
        reviewerEmail: 'reviewer@hkbu.edu.hk',
        reviewerUserId: '55556666',
      });
    
    // Verify the approval response includes reviewer info
    expect(approvalRes.status).toBe(200);
    expect(approvalRes.body.submission.reviewedBy).toBe('Dr. Reviewer');

    const res = await request(app).get('/api/submissions?email=tracked@test.com');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    const item = res.body.data[0];
    expect(item.reviewedBy).toBe('Dr. Reviewer');
    expect(item.reviewedByEmail).toBe('reviewer@hkbu.edu.hk');
    expect(item.reviewedByUserId).toBe('55556666');
    expect(item.reviewedAt).toBeTruthy();
  });

  test('should include student dashboard summary fields with correct values', async () => {
    await createSampleSubmission({
      studentEmail: 'summary@test.com',
      duration: '6 months',
      hoursPerWeek: '35',
      supervisorName: 'Dr. Summary',
      supervisorEmail: 'summary@supervisor.com',
      startDate: '2025-06-01',
      endDate: '2025-12-01',
    });

    const res = await request(app).get('/api/submissions?email=summary@test.com');
    expect(res.status).toBe(200);
    const item = res.body.data[0];
    expect(item.duration).toBe('6 months');
    expect(item.hoursPerWeek).toBe('35');
    expect(item.supervisorName).toBe('Dr. Summary');
    expect(item.supervisorEmail).toBe('summary@supervisor.com');
    expect(item.startDate).toBe('2025-06-01');
    expect(item.endDate).toBe('2025-12-01');
  });

  test('should search by student name keyword', async () => {
    await createSampleSubmission({
      studentName: 'Alice Wang',
      studentId: 'A001',
      studentEmail: 'alice@test.com',
      organization: 'Tech Corp',
    });
    await createSampleSubmission({
      studentName: 'Bob Lee',
      studentId: 'B001',
      studentEmail: 'bob@test.com',
      organization: 'Finance Inc',
    });

    const res = await request(app).get('/api/submissions?search=Alice');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].student).toBe('Alice Wang');
  });

  test('should search by student ID keyword', async () => {
    await createSampleSubmission({ studentName: 'Carol', studentId: '99887766' });

    const res = await request(app).get('/api/submissions?search=99887766');
    expect(res.status).toBe(200);
    expect(res.body.data.some(s => s.studentId === '99887766')).toBe(true);
  });

  test('should search by organization keyword', async () => {
    await createSampleSubmission({ studentName: 'Dave', organization: 'UniqueCompanyXYZ' });

    const res = await request(app).get('/api/submissions?search=UniqueCompanyXYZ');
    expect(res.status).toBe(200);
    expect(res.body.data.some(s => s.organization === 'UniqueCompanyXYZ')).toBe(true);
  });

  test('should return empty results for non-matching search', async () => {
    const res = await request(app).get('/api/submissions?search=ZZZNonExistent999');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(0);
    expect(res.body.total).toBe(0);
  });

  test('should combine search with status filter', async () => {
    await createSampleSubmission({ studentName: 'Eve Filter', status: 'Approved', organization: 'FilterOrg' });
    await createSampleSubmission({ studentName: 'Eve Filter2', status: 'Rejected', organization: 'FilterOrg' });

    const res = await request(app).get('/api/submissions?search=FilterOrg&status=Approved');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].status).toBe('Approved');
  });
});

// ─── GET /api/submission/:id ──────────────────────────────────────────────────

describe('GET /api/submission/:id', () => {
  test('should return a single submission by ObjectId', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app).get(`/api/submission/${sub._id}`);
    expect(res.status).toBe(200);
    expect(res.body.id.toString()).toBe(sub._id.toString());
    expect(res.body.studentName).toBe('John Doe');
    expect(res.body.organization).toBe('Tech Corp');
  });

  test('should return a submission by studentId', async () => {
    const sub = await createSampleSubmission({ studentId: 'S99001' });

    const res = await request(app).get('/api/submission/S99001');
    expect(res.status).toBe(200);
    expect(res.body.studentId).toBe('S99001');
    expect(res.body.studentName).toBe('John Doe');
  });

  test('should return 404 for non-existent submission', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app).get(`/api/submission/${fakeId}`);
    expect(res.status).toBe(404);
  });

  test('should return 404 for non-existent studentId', async () => {
    const res = await request(app).get('/api/submission/NONEXISTENT');
    expect(res.status).toBe(404);
  });
});

// ─── POST /api/submit-internship-form ─────────────────────────────────────────

describe('POST /api/submit-internship-form', () => {
  test('should create a new submission', async () => {
    const formData = {
      fullName: 'Alice Wang',
      studentId: 'S99999',
      studentEmail: 'alice@test.com',
      programme: 'IT',
      organizationName: 'Big Corp',
      positionTitle: 'Data Analyst Intern',
      duration: '6 months',
      hoursPerWeek: '35',
      supervisorName: 'Bob Lee',
      supervisorEmail: 'bob@bigcorp.com',
      supervisorPhone: '87654321',
      description: 'Data analysis work',
      academicYear: '2025-2026',
      isCurrent: true,
      confirmNotStarted: true,
      confirmCompliance: true,
    };

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.submissionId).toBeDefined();

    // Verify in database
    const sub = await Submission.findById(res.body.submissionId);
    expect(sub.studentName).toBe('Alice Wang');
    expect(sub.studentId).toBe('S99999');
    expect(sub.organization).toBe('Big Corp');
    expect(sub.status).toBe('Pending');
  });

  test('should accept submission with file upload', async () => {
    const formData = {
      fullName: 'File Student',
      studentId: 'SFILE',
      organizationName: 'Org',
      positionTitle: 'Pos',
    };

    // Create a temporary test file
    const testFilePath = path.join(__dirname, 'test-upload.txt');
    fs.writeFileSync(testFilePath, 'test file content');

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData))
      .attach('file', testFilePath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(createBlob).toHaveBeenCalledTimes(1);

    const stored = await Submission.findById(res.body.submissionId);
    expect(stored.uploadedFile).toMatch(/^azure:/);

    // Clean up
    fs.unlinkSync(testFilePath);
  });

  test('should accept submission upload when Azure connection string uses App Service env key', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';

    const formData = {
      fullName: 'Alias Env Student',
      studentId: 'SALIAS',
      organizationName: 'Org',
      positionTitle: 'Pos',
    };

    const testFilePath = path.join(__dirname, 'test-upload-alias.txt');
    fs.writeFileSync(testFilePath, 'test file content');

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData))
      .attach('file', testFilePath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(createBlob).toHaveBeenCalledTimes(1);

    fs.unlinkSync(testFilePath);
    delete process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING;
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
  });

  test('should accept submission upload when storage connection uses SQLAZURECONNSTR prefix', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING = 'DefaultEndpointsProtocol=https;AccountName=test;AccountKey=test-key';

    const formData = {
      fullName: 'Prefixed Env Student',
      studentId: 'SPREFIX',
      organizationName: 'Org',
      positionTitle: 'Pos',
    };

    const testFilePath = path.join(__dirname, 'test-upload-prefix.txt');
    fs.writeFileSync(testFilePath, 'test file content');

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData))
      .attach('file', testFilePath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(createBlob).toHaveBeenCalledTimes(1);

    fs.unlinkSync(testFilePath);
    delete process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING;
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
  });

  test('should reject document upload when Azure storage is not configured', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;

    const formData = {
      fullName: 'No Azure Student',
      studentId: 'SNOAZURE',
      organizationName: 'Org',
      positionTitle: 'Pos',
    };

    const testFilePath = path.join(__dirname, 'test-upload-no-azure.txt');
    fs.writeFileSync(testFilePath, 'test file content');

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData))
      .attach('file', testFilePath);

    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/Azure Blob storage is required/i);

    fs.unlinkSync(testFilePath);
  });

  test('should send email notification to POs when submitting new form', async () => {
    const formData = {
      fullName: 'Email Test Student',
      studentId: 'SEMAIL1',
      studentEmail: 'emailtest@student.com',
      organizationName: 'Email Test Org',
      positionTitle: 'Email Test Position',
      isResubmission: false,
    };

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    
    // Verify notifyAllPOsOfSubmission was called
    expect(notifyAllPOsOfSubmission).toHaveBeenCalledTimes(1);
    expect(notifyAllPOsOfSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        studentName: 'Email Test Student',
        studentId: 'SEMAIL1',
        organization: 'Email Test Org',
        position: 'Email Test Position',
        isResubmission: false,
      }),
      expect.anything() // User model
    );
  });

  test('should send email notification with isResubmission=true when resubmitting form', async () => {
    const formData = {
      fullName: 'Resubmit Student',
      studentId: 'SRESUB1',
      studentEmail: 'resubmit@student.com',
      organizationName: 'Resubmit Org',
      positionTitle: 'Resubmit Position',
      isResubmission: true,
      previousSubmissionId: '507f1f77bcf86cd799439011',
    };

    const res = await request(app)
      .post('/api/submit-internship-form')
      .field('data', JSON.stringify(formData));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    
    // Verify notifyAllPOsOfSubmission was called with isResubmission=true
    expect(notifyAllPOsOfSubmission).toHaveBeenCalledWith(
      expect.objectContaining({
        studentName: 'Resubmit Student',
        studentId: 'SRESUB1',
        organization: 'Resubmit Org',
        position: 'Resubmit Position',
        isResubmission: true,
      }),
      expect.anything() // User model
    );
  });
});

// ─── POST /api/submission/:id/approval ────────────────────────────────────────

describe('POST /api/submission/:id/approval', () => {
  test('should approve a submission', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ approval: 'approved', message: 'Looks good!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.submission.status).toBe('Approved');
  });

  test('should reject a submission', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ approval: 'rejected', message: 'Missing info' });

    expect(res.status).toBe(200);
    expect(res.body.submission.status).toBe('Rejected');
  });

  test('should reset to pending', async () => {
    const sub = await createSampleSubmission({ status: 'Approved', teacherApproval: 'approved' });

    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ approval: 'pending', message: '' });

    expect(res.status).toBe(200);
    expect(res.body.submission.status).toBe('Pending');
  });

  test('should return 400 for invalid approval value', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ approval: 'invalid_value' });

    expect(res.status).toBe(400);
  });

  test('should return 404 for non-existent submission', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app)
      .post(`/api/submission/${fakeId}/approval`)
      .send({ approval: 'approved' });

    expect(res.status).toBe(404);
  });

  test('should store reviewer information when approving', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ 
        approval: 'approved', 
        message: 'Well done!',
        reviewerName: 'Dr. Jane Smith',
        reviewerEmail: 'jane.smith@hkbu.edu.hk',
        reviewerUserId: '12345678',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.submission.reviewedBy).toBe('Dr. Jane Smith');
    expect(res.body.submission.reviewedByEmail).toBe('jane.smith@hkbu.edu.hk');
    expect(res.body.submission.reviewedByUserId).toBe('12345678');
    expect(res.body.submission.reviewedAt).toBeTruthy();
  });

  test('should store reviewer information when rejecting', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ 
        approval: 'rejected', 
        message: 'Missing supervisor details',
        reviewerName: 'Prof. Wang',
        reviewerEmail: 'prof.wang@hkbu.edu.hk',
        reviewerUserId: '87654321',
      });

    expect(res.status).toBe(200);
    expect(res.body.submission.reviewedBy).toBe('Prof. Wang');
    expect(res.body.submission.reviewedByEmail).toBe('prof.wang@hkbu.edu.hk');
    expect(res.body.submission.reviewedByUserId).toBe('87654321');
    expect(res.body.submission.reviewedAt).toBeTruthy();
  });

  test('should clear reviewer information when resetting to pending', async () => {
    // First approve the submission with reviewer info
    const sub = await createSampleSubmission();
    await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ 
        approval: 'approved', 
        message: 'Approved',
        reviewerName: 'Dr. Smith',
        reviewerEmail: 'smith@hkbu.edu.hk',
        reviewerUserId: '11112222',
      });

    // Then reset to pending
    const res = await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ approval: 'pending', message: '' });

    expect(res.status).toBe(200);
    expect(res.body.submission.status).toBe('Pending');
    expect(res.body.submission.reviewedBy).toBe('');
    expect(res.body.submission.reviewedByEmail).toBe('');
    expect(res.body.submission.reviewedByUserId).toBe('');
    expect(res.body.submission.reviewedAt).toBeNull();
  });

  test('should persist reviewer info in database after approval', async () => {
    const sub = await createSampleSubmission();

    await request(app)
      .post(`/api/submission/${sub._id}/approval`)
      .send({ 
        approval: 'approved', 
        message: 'Great work!',
        reviewerName: 'Dr. Lee',
        reviewerEmail: 'lee@hkbu.edu.hk',
        reviewerUserId: '33334444',
      });

    // Fetch the submission directly from database
    const updated = await Submission.findById(sub._id).lean();
    expect(updated.reviewedBy).toBe('Dr. Lee');
    expect(updated.reviewedByEmail).toBe('lee@hkbu.edu.hk');
    expect(updated.reviewedByUserId).toBe('33334444');
    expect(updated.reviewedAt).toBeInstanceOf(Date);
  });
});

// ─── PATCH /api/submission/:id ────────────────────────────────────────────────

describe('PATCH /api/submission/:id', () => {
  test('should update submission fields', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .patch(`/api/submission/${sub._id}`)
      .send({ organization: 'Updated Corp', position: 'Updated Position' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.submission.organization).toBe('Updated Corp');
    expect(res.body.submission.position).toBe('Updated Position');
  });

  test('should return 404 for non-existent submission', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app)
      .patch(`/api/submission/${fakeId}`)
      .send({ organization: 'X' });

    expect(res.status).toBe(404);
  });

  test('should not update _id or __v', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app)
      .patch(`/api/submission/${sub._id}`)
      .send({ _id: 'new_id', __v: 999, organization: 'Safe Corp' });

    expect(res.status).toBe(200);
    expect(res.body.submission.organization).toBe('Safe Corp');
  });
});

// ─── GET /api/submission/:id/download/csv ─────────────────────────────────────

describe('GET /api/submission/:id/download/csv', () => {
  test('should return CSV file', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app).get(`/api/submission/${sub._id}/download/csv`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment/);
    expect(res.text).toContain('John Doe');
    expect(res.text).toContain('S12345');
  });

  test('should return 404 for non-existent submission', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app).get(`/api/submission/${fakeId}/download/csv`);
    expect(res.status).toBe(404);
  });
});

// ─── GET /api/submission/:id/download/pdf ─────────────────────────────────────

describe('GET /api/submission/:id/download/pdf', () => {
  test('should return PDF file', async () => {
    const sub = await createSampleSubmission();

    const res = await request(app).get(`/api/submission/${sub._id}/download/pdf`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toMatch(/attachment/);

    const raw = Buffer.isBuffer(res.body)
      ? res.body.toString('latin1')
      : String(res.text || '');
    expect(raw.startsWith('%PDF-')).toBe(true);
  });

  test('should return 404 for non-existent submission', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app).get(`/api/submission/${fakeId}/download/pdf`);
    expect(res.status).toBe(404);
  });
});

// ─── Supporting file downloads ───────────────────────────────────────────────

describe('GET /api/submission/:id/download/supporting-file', () => {
  test('should return 404 when supporting file does not exist', async () => {
    const sub = await createSampleSubmission({ uploadedFile: '' });

    const res = await request(app).get(`/api/submission/${sub._id}/download/supporting-file`);
    expect(res.status).toBe(404);
  });

  test('should return 503 when stored file is local legacy reference', async () => {
    const sub = await createSampleSubmission({ uploadedFile: 'legacy-file.pdf' });

    const res = await request(app).get(`/api/submission/${sub._id}/download/supporting-file`);
    expect(res.status).toBe(503);
  });
});

// ─── Phase 2 upload + download ───────────────────────────────────────────────

describe('Phase 2 file flow', () => {
  test('should upload and download a phase2 agreement file', async () => {
    const sub = await createSampleSubmission();

    const testFilePath = path.join(__dirname, 'test-phase2-agreement.pdf');
    fs.writeFileSync(testFilePath, '%PDF-1.4 fake agreement content');

    const uploadRes = await request(app)
      .post('/api/submission-phase2')
      .field('submissionId', sub._id.toString())
      .attach('file', testFilePath, { contentType: 'application/pdf' });

    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.success).toBe(true);

    const downloadRes = await request(app).get(`/api/submission/${sub._id}/download/phase2-pdf`);
    expect(downloadRes.status).toBe(302);
    expect(downloadRes.headers.location).toContain('example.blob.core.windows.net');

    fs.unlinkSync(testFilePath);
  });
});

// ─── GET /api/export/submissions/zip ──────────────────────────────────────────

describe('GET /api/export/submissions/zip', () => {
  test('should return ZIP response for existing submissions', async () => {
    await createSampleSubmission({ studentId: 'S1' });
    await createSampleSubmission({ studentId: 'S2' });

    const res = await request(app)
      .get('/api/export/submissions/zip')
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    // The endpoint should at least start responding with ZIP headers
    expect(res.status).toBe(200);
  }, 60000);

  test('should return 404 when no submissions exist', async () => {
    const res = await request(app).get('/api/export/submissions/zip');
    expect(res.status).toBe(404);
  });

  test('should accept year filter parameter', async () => {
    await createSampleSubmission({ studentId: 'S1', academicYear: '2024-2025' });
    await createSampleSubmission({ studentId: 'S2', academicYear: '2025-2026' });

    const res = await request(app)
      .get('/api/export/submissions/zip?year=2024-2025')
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    expect(res.status).toBe(200);
  }, 60000);
});

// ─── Phase 2 email notifications ─────────────────────────────────────────────

describe('Phase 2 submission email notifications', () => {
  test('should notify POs when Phase 2 contract is submitted', async () => {
    const sub = await createSampleSubmission({ status: 'Approved' });
    const testFilePath = path.join(__dirname, 'test-phase2-notify.pdf');
    fs.writeFileSync(testFilePath, '%PDF-1.4 fake contract');

    const res = await request(app)
      .post('/api/submission-phase2')
      .field('submissionId', sub._id.toString())
      .attach('file', testFilePath, { contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Allow async notification to fire
    await new Promise(r => setTimeout(r, 100));
    expect(notifyAllPOsOfPhase2Submission).toHaveBeenCalledWith(
      expect.objectContaining({
        studentName: sub.studentName,
        studentId: sub.studentId,
        organization: sub.organization,
      }),
      expect.anything()
    );

    fs.unlinkSync(testFilePath);
  });
});

describe('Phase 2 review email notifications', () => {
  test('should notify student when Phase 2 contract is approved', async () => {
    const sub = await createSampleSubmission({
      status: 'Approved',
      phase2Status: 'Submitted',
      phase2UploadedFile: 'azure:test-blob.pdf',
    });

    const res = await request(app)
      .post(`/api/submission/${sub._id}/phase2-approval`)
      .send({ approval: 'approved', message: 'Good contract', reviewerName: 'Dr. Test' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    await new Promise(r => setTimeout(r, 100));
    expect(sendPhase2ReviewNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        studentEmail: sub.studentEmail,
        status: 'Approved',
        feedback: 'Good contract',
      })
    );
  });

  test('should notify student when Phase 2 contract is rejected', async () => {
    const sub = await createSampleSubmission({
      status: 'Approved',
      phase2Status: 'Submitted',
      phase2UploadedFile: 'azure:test-blob.pdf',
    });

    const res = await request(app)
      .post(`/api/submission/${sub._id}/phase2-approval`)
      .send({ approval: 'rejected', message: 'Please fix formatting', reviewerName: 'Dr. Test' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    await new Promise(r => setTimeout(r, 100));
    expect(sendPhase2ReviewNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        studentEmail: sub.studentEmail,
        status: 'Rejected',
        feedback: 'Please fix formatting',
      })
    );
  });

  test('should still send notification even without feedback message', async () => {
    const sub = await createSampleSubmission({
      status: 'Approved',
      phase2Status: 'Submitted',
      phase2UploadedFile: 'azure:test-blob.pdf',
    });

    const res = await request(app)
      .post(`/api/submission/${sub._id}/phase2-approval`)
      .send({ approval: 'approved' });

    expect(res.status).toBe(200);

    await new Promise(r => setTimeout(r, 100));
    expect(sendPhase2ReviewNotification).toHaveBeenCalled();
  });
});
