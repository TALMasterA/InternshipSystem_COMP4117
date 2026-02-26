/**
 * Contracts Routes Tests
 *
 * Tests for:
 *   POST /api/submit-contract
 *   GET  /api/contracts
 */

const request = require('supertest');
const path = require('path');
const fs = require('fs');
const Contract = require('../../models/Contract.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');
const createTestApp = require('../app.js');

let app;

beforeAll(async () => {
  await connectTestDB();
  app = createTestApp();
});
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

describe('POST /api/submit-contract', () => {
  test('should upload a contract successfully', async () => {
    // Create a temporary PDF-like file for testing
    const testFilePath = path.join(__dirname, 'test-contract.pdf');
    fs.writeFileSync(testFilePath, '%PDF-1.4 test pdf content');

    const res = await request(app)
      .post('/api/submit-contract')
      .field('studentName', 'Alice Wang')
      .field('studentId', 'S54321')
      .attach('file', testFilePath, { contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/uploaded/i);

    // Verify in database
    const contracts = await Contract.find();
    expect(contracts).toHaveLength(1);
    expect(contracts[0].studentName).toBe('Alice Wang');
    expect(contracts[0].studentId).toBe('S54321');
    expect(contracts[0].fileName).toBe('test-contract.pdf');

    // Clean up
    fs.unlinkSync(testFilePath);
  });

  test('should return 400 if no file is uploaded', async () => {
    const res = await request(app)
      .post('/api/submit-contract')
      .field('studentName', 'Alice')
      .field('studentId', 'S54321');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/no file/i);
  });
});

describe('GET /api/contracts', () => {
  beforeEach(async () => {
    await Contract.create([
      { studentName: 'Alice', studentId: 'S1', fileName: 'a.pdf', fileUrl: '/uploads/contracts/a.pdf' },
      { studentName: 'Bob', studentId: 'S2', fileName: 'b.pdf', fileUrl: '/uploads/contracts/b.pdf' },
    ]);
  });

  test('should return all contracts', async () => {
    const res = await request(app).get('/api/contracts');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].id).toBeDefined();
    expect(res.body[0].studentName).toBeDefined();
    expect(res.body[0].fileName).toBeDefined();
  });

  test('should return contracts sorted by newest first', async () => {
    const res = await request(app).get('/api/contracts');

    expect(res.status).toBe(200);
    // Bob (created second) should appear first due to sort by _id desc
    expect(res.body[0].studentName).toBe('Bob');
    expect(res.body[1].studentName).toBe('Alice');
  });

  test('should return empty array when no contracts exist', async () => {
    await Contract.deleteMany();
    const res = await request(app).get('/api/contracts');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
