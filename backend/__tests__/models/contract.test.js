/**
 * Contract Model Tests
 */

const mongoose = require('mongoose');
const Contract = require('../../models/Contract.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');

beforeAll(async () => await connectTestDB());
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

describe('Contract Model', () => {
  const validContract = {
    studentName: 'Alice Wang',
    studentId: 'S54321',
    fileName: 'contract.pdf',
    fileUrl: '/uploads/contracts/contract-123.pdf',
  };

  test('should create a contract with valid fields', async () => {
    const contract = await Contract.create(validContract);
    expect(contract.studentName).toBe('Alice Wang');
    expect(contract.studentId).toBe('S54321');
    expect(contract.fileName).toBe('contract.pdf');
    expect(contract.fileUrl).toBe('/uploads/contracts/contract-123.pdf');
    expect(contract.status).toBe('Pending Review');
    expect(contract._id).toBeDefined();
    expect(contract.uploadedAt).toBeDefined();
  });

  test('should fail without required studentName', async () => {
    const { studentName, ...data } = validContract;
    await expect(Contract.create(data)).rejects.toThrow();
  });

  test('should fail without required studentId', async () => {
    const { studentId, ...data } = validContract;
    await expect(Contract.create(data)).rejects.toThrow();
  });

  test('should fail without required fileName', async () => {
    const { fileName, ...data } = validContract;
    await expect(Contract.create(data)).rejects.toThrow();
  });

  test('should fail without required fileUrl', async () => {
    const { fileUrl, ...data } = validContract;
    await expect(Contract.create(data)).rejects.toThrow();
  });

  test('should default status to Pending Review', async () => {
    const contract = await Contract.create(validContract);
    expect(contract.status).toBe('Pending Review');
  });

  test('should only accept valid status enum values', async () => {
    await expect(Contract.create({ ...validContract, status: 'Invalid' }))
      .rejects.toThrow();
  });

  test('should accept valid status values', async () => {
    const c1 = await Contract.create({ ...validContract, studentId: 'S1', status: 'Pending Review' });
    const c2 = await Contract.create({ ...validContract, studentId: 'S2', status: 'Approved' });
    const c3 = await Contract.create({ ...validContract, studentId: 'S3', status: 'Rejected' });
    expect(c1.status).toBe('Pending Review');
    expect(c2.status).toBe('Approved');
    expect(c3.status).toBe('Rejected');
  });

  test('should trim studentName and studentId', async () => {
    const contract = await Contract.create({
      ...validContract,
      studentName: '  Alice Wang  ',
      studentId: '  S54321  ',
    });
    expect(contract.studentName).toBe('Alice Wang');
    expect(contract.studentId).toBe('S54321');
  });
});
