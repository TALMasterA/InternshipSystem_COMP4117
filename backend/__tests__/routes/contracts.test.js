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

jest.mock('../../utils/azure-blob.js', () => ({
  createBlob: jest.fn(async () => ({
    blobName: 'mock-contract-blob.pdf',
    url: 'https://example.blob.core.windows.net/bookings/mock-contract-blob.pdf',
  })),
  resolveStorageConnectionString: jest.fn(() => process.env.AZURE_STORAGE_CONNECTION_STRING || process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING || process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING || ''),
}));

const Contract = require('../../models/Contract.js');
const { createBlob } = require('../../utils/azure-blob.js');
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
  delete process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING;
  delete process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING;
  await closeTestDB();
});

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
    expect(contracts[0].fileUrl).toMatch(/^azure:/);
    expect(createBlob).toHaveBeenCalledTimes(1);

    // Clean up
    fs.unlinkSync(testFilePath);
  });

  test('should accept Azure connection string from App Service style env key', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';

    const testFilePath = path.join(__dirname, 'test-contract-appservice.pdf');
    fs.writeFileSync(testFilePath, '%PDF-1.4 app service env test');

    const res = await request(app)
      .post('/api/submit-contract')
      .field('studentName', 'Azure Env')
      .field('studentId', 'SENV001')
      .attach('file', testFilePath, { contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(createBlob).toHaveBeenCalledTimes(1);

    fs.unlinkSync(testFilePath);
    delete process.env.CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING;
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
  });

  test('should accept Azure connection string with SQLAZURECONNSTR prefix', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;
    process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING = 'DefaultEndpointsProtocol=https;AccountName=test;AccountKey=test-key';

    const testFilePath = path.join(__dirname, 'test-contract-sqlazureconnstr.pdf');
    fs.writeFileSync(testFilePath, '%PDF-1.4 sqlazureconnstr env test');

    const res = await request(app)
      .post('/api/submit-contract')
      .field('studentName', 'Prefixed Env')
      .field('studentId', 'SPREFIX001')
      .attach('file', testFilePath, { contentType: 'application/pdf' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(createBlob).toHaveBeenCalledTimes(1);

    fs.unlinkSync(testFilePath);
    delete process.env.SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING;
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
  });

  test('should reject contract upload when Azure storage is not configured', async () => {
    delete process.env.AZURE_STORAGE_CONNECTION_STRING;

    const testFilePath = path.join(__dirname, 'test-contract-no-azure.pdf');
    fs.writeFileSync(testFilePath, '%PDF-1.4 no azure test');

    const res = await request(app)
      .post('/api/submit-contract')
      .field('studentName', 'No Azure')
      .field('studentId', 'SNOAZURE')
      .attach('file', testFilePath, { contentType: 'application/pdf' });

    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/Azure Blob storage is required/i);

    fs.unlinkSync(testFilePath);
    process.env.AZURE_STORAGE_CONNECTION_STRING = 'UseDevelopmentStorage=true';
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
      { studentName: 'Alice', studentId: 'S1', fileName: 'a.pdf', fileUrl: 'azure:blob-a.pdf' },
      { studentName: 'Bob', studentId: 'S2', fileName: 'b.pdf', fileUrl: 'azure:blob-b.pdf' },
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
