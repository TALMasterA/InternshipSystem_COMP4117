/**
 * Admin Routes Tests
 *
 * Tests for:
 *   POST /api/admin/import-students
 *   POST /api/admin/send-email
 *   GET  /api/admin/stats
 */

const request = require('supertest');
const Submission = require('../../models/Submission.js');
const User = require('../../models/User.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');
const createTestApp = require('../app.js');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

let app;

beforeAll(async () => {
  await connectTestDB();
  app = createTestApp();
});
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

// Helper: create an Excel buffer with test data
function createTestExcel(rows) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

// ─── POST /api/admin/import-students ──────────────────────────────────────────

describe('POST /api/admin/import-students', () => {
  test('should import students from Excel', async () => {
    const excelRows = [
      {
        studentName: 'Alice Wang',
        studentId: 'S001',
        studentEmail: 'alice@test.com',
        programme: 'CS',
        organization: 'Tech Corp',
        position: 'Intern',
        duration: '3 months',
        hoursPerWeek: '40',
        supervisorName: 'Jane',
        supervisorEmail: 'jane@corp.com',
        description: 'Dev work',
      },
      {
        studentName: 'Bob Lee',
        studentId: 'S002',
        organization: 'Big Corp',
        position: 'Analyst',
      },
    ];

    const buffer = createTestExcel(excelRows);
    const tempFile = path.join(__dirname, 'test-import.xlsx');
    fs.writeFileSync(tempFile, buffer);

    const res = await request(app)
      .post('/api/admin/import-students')
      .attach('file', tempFile);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.inserted).toBe(2);
    expect(res.body.total).toBe(2);

    // Verify in database
    const submissions = await Submission.find();
    expect(submissions).toHaveLength(2);

    fs.unlinkSync(tempFile);
  });

  test('should skip duplicate students (same studentId + academicYear)', async () => {
    // Pre-create a submission
    await Submission.create({
      studentName: 'Alice', studentId: 'S001',
      organization: 'Org', position: 'Pos',
      academicYear: '2025-2026',
    });

    const excelRows = [
      { studentName: 'Alice', studentId: 'S001', organization: 'Org', position: 'Pos' },
      { studentName: 'Bob', studentId: 'S002', organization: 'Org2', position: 'Pos2' },
    ];

    const buffer = createTestExcel(excelRows);
    const tempFile = path.join(__dirname, 'test-import-dup.xlsx');
    fs.writeFileSync(tempFile, buffer);

    const res = await request(app)
      .post('/api/admin/import-students')
      .field('academicYear', '2025-2026')
      .attach('file', tempFile);

    expect(res.status).toBe(200);
    expect(res.body.inserted).toBe(1);
    expect(res.body.skipped).toBe(1);

    fs.unlinkSync(tempFile);
  });

  test('should report errors for rows with missing required fields', async () => {
    const excelRows = [
      { studentName: 'No Org', studentId: 'S003', organization: '', position: 'Pos' },
    ];

    const buffer = createTestExcel(excelRows);
    const tempFile = path.join(__dirname, 'test-import-err.xlsx');
    fs.writeFileSync(tempFile, buffer);

    const res = await request(app)
      .post('/api/admin/import-students')
      .attach('file', tempFile);

    expect(res.status).toBe(200);
    expect(res.body.errors.length).toBeGreaterThan(0);
    expect(res.body.inserted).toBe(0);

    fs.unlinkSync(tempFile);
  });

  test('should return 400 if no file uploaded', async () => {
    const res = await request(app)
      .post('/api/admin/import-students');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/no file/i);
  });
});

// ─── POST /api/admin/send-email ───────────────────────────────────────────────

describe('POST /api/admin/send-email', () => {
  test('should return 400 if required fields are missing', async () => {
    const res = await request(app)
      .post('/api/admin/send-email')
      .send({ to: 'test@test.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/required/i);
  });

  test('should return 400 if "to" is missing', async () => {
    const res = await request(app)
      .post('/api/admin/send-email')
      .send({ subject: 'Test', body: 'Test body' });

    expect(res.status).toBe(400);
  });

  test('should return 503 if no email service is configured', async () => {
    // Ensure no email env vars are set
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;

    const res = await request(app)
      .post('/api/admin/send-email')
      .send({ to: 'test@test.com', subject: 'Test', body: 'Test body' });

    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/not configured/i);
  });
});

// ─── GET /api/admin/stats ─────────────────────────────────────────────────────

describe('GET /api/admin/stats', () => {
  beforeEach(async () => {
    // Create sample submissions
    await Submission.create([
      { studentName: 'A', studentId: 'S1', organization: 'O1', position: 'P1', status: 'Pending', academicYear: '2025-2026' },
      { studentName: 'B', studentId: 'S2', organization: 'O2', position: 'P2', status: 'Pending', academicYear: '2025-2026' },
      { studentName: 'C', studentId: 'S3', organization: 'O3', position: 'P3', status: 'Approved', academicYear: '2025-2026' },
      { studentName: 'D', studentId: 'S4', organization: 'O4', position: 'P4', status: 'Rejected', academicYear: '2024-2025' },
    ]);
    // Create sample users
    await User.create([
      { email: 'u1@test.com', password: 'p', role: 'student' },
      { email: 'u2@test.com', password: 'p', role: 'po' },
    ]);
  });

  test('should return correct stats', async () => {
    const res = await request(app).get('/api/admin/stats');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);
    expect(res.body.pending).toBe(2);
    expect(res.body.approved).toBe(1);
    expect(res.body.rejected).toBe(1);
    expect(res.body.users).toBe(2);
    expect(res.body.years).toContain('2025-2026');
    expect(res.body.years).toContain('2024-2025');
  });

  test('should return zero counts when database is empty', async () => {
    await Submission.deleteMany();
    await User.deleteMany();

    const res = await request(app).get('/api/admin/stats');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect(res.body.pending).toBe(0);
    expect(res.body.approved).toBe(0);
    expect(res.body.rejected).toBe(0);
    expect(res.body.users).toBe(0);
  });
});

// ─── GET /api/admin/email-config ──────────────────────────────────────────────

describe('GET /api/admin/email-config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test('should return configured: false when no email service is set', async () => {
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.AZURE_COMMUNICATION_CONNECTION_STRING;
    delete process.env.AZURE_EMAIL_SENDER;

    const res = await request(app).get('/api/admin/email-config');

    expect(res.status).toBe(200);
    expect(res.body.configured).toBe(false);
    expect(res.body.message).toMatch(/not configured/i);
  });

  test('should return configured: true when SMTP vars are set', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'password';
    process.env.SMTP_FROM = 'HKBU System <noreply@hkbu.edu.hk>';

    const res = await request(app).get('/api/admin/email-config');

    expect(res.status).toBe(200);
    expect(res.body.configured).toBe(true);
    expect(res.body.provider).toBe('smtp');
    expect(res.body.host).toBe('smtp.test.com');
    expect(res.body.user).toBe('user@test.com');
    expect(res.body.from).toBe('HKBU System <noreply@hkbu.edu.hk>');
    expect(res.body.message).toContain('Emails will be sent via');
  });

  test('should return configured: true when Azure Communication Services vars are set', async () => {
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    process.env.AZURE_COMMUNICATION_CONNECTION_STRING = 'endpoint=https://test.communication.azure.com/;accesskey=testkey';
    process.env.AZURE_EMAIL_SENDER = 'DoNotReply@test.azurecomm.net';

    const res = await request(app).get('/api/admin/email-config');

    expect(res.status).toBe(200);
    expect(res.body.configured).toBe(true);
    expect(res.body.provider).toBe('azure-communication-services');
    expect(res.body.from).toBe('DoNotReply@test.azurecomm.net');
    expect(res.body.acsEndpoint).toBe('https://test.communication.azure.com/');
    expect(res.body.message).toContain('azure-communication-services');
  });

  test('should not expose password in response', async () => {
    process.env.SMTP_HOST = 'smtp.test.com';
    process.env.SMTP_USER = 'user@test.com';
    process.env.SMTP_PASS = 'secret-password';

    const res = await request(app).get('/api/admin/email-config');

    expect(res.body.password).toBeUndefined();
    expect(res.body.pass).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('secret-password');
  });
});
