/**
 * Export Routes Tests
 *
 * Tests for:
 *   GET /api/export/applications/pdf
 *   GET /api/export/applications/csv
 */

const request = require('supertest');
const Submission = require('../../models/Submission.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');
const createTestApp = require('../app.js');

let app;

beforeAll(async () => {
  await connectTestDB();
  app = createTestApp();
});
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

async function createSampleSubmissions() {
  await Submission.create([
    {
      studentName: 'Alice', studentId: 'S1', organization: 'Org1',
      position: 'Intern', duration: '3 months', status: 'Approved',
      teacherMessage: 'Good job',
    },
    {
      studentName: 'Bob', studentId: 'S2', organization: 'Org2',
      position: 'Analyst', duration: '6 months', status: 'Pending',
    },
    {
      studentName: 'Charlie', studentId: 'S3', organization: 'Org3',
      position: 'Designer', duration: '4 months', status: 'Rejected',
      teacherMessage: 'Missing info',
    },
  ]);
}

// ─── GET /api/export/applications/pdf ─────────────────────────────────────────

describe('GET /api/export/applications/pdf', () => {
  test('should return a PDF report', async () => {
    await createSampleSubmissions();

    const res = await request(app).get('/api/export/applications/pdf');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
    expect(res.headers['content-disposition']).toMatch(/attachment/);
    expect(res.headers['content-disposition']).toMatch(/internship-applications\.pdf/);

    const raw = Buffer.isBuffer(res.body)
      ? res.body.toString('latin1')
      : String(res.text || '');
    expect(raw.startsWith('%PDF-')).toBe(true);
  });

  test('should return PDF even when database is empty', async () => {
    const res = await request(app).get('/api/export/applications/pdf');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
  });
});

// ─── GET /api/export/applications/csv ─────────────────────────────────────────

describe('GET /api/export/applications/csv', () => {
  test('should return a CSV file', async () => {
    await createSampleSubmissions();

    const res = await request(app).get('/api/export/applications/csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment/);
  });

  test('should contain header row and data rows', async () => {
    await createSampleSubmissions();

    const res = await request(app).get('/api/export/applications/csv');
    // Remove BOM marker for comparison
    const text = res.text.replace(/^\uFEFF/, '');
    const lines = text.split('\n').filter((l) => l.trim());

    // Header + 3 data rows
    expect(lines.length).toBe(4);
    expect(lines[0]).toContain('Student Name');
    expect(lines[0]).toContain('Organization');
    expect(lines[0]).toContain('Status');
  });

  test('should include all submission data', async () => {
    await createSampleSubmissions();

    const res = await request(app).get('/api/export/applications/csv');
    const text = res.text.replace(/^\uFEFF/, '');
    expect(text).toContain('Alice');
    expect(text).toContain('Bob');
    expect(text).toContain('Charlie');
    expect(text).toContain('Org1');
    expect(text).toContain('Approved');
    expect(text).toContain('Pending');
    expect(text).toContain('Rejected');
  });

  test('should return CSV even when database is empty', async () => {
    const res = await request(app).get('/api/export/applications/csv');
    expect(res.status).toBe(200);
    const text = res.text.replace(/^\uFEFF/, '');
    const lines = text.split('\n').filter((l) => l.trim());
    // Only header row
    expect(lines.length).toBe(1);
  });
});
