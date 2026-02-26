/**
 * Submission Model Tests
 */

const mongoose = require('mongoose');
const Submission = require('../../models/Submission.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');

beforeAll(async () => await connectTestDB());
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

describe('Submission Model', () => {
  const validSubmission = {
    studentName: 'John Doe',
    studentId: 'S12345',
    studentEmail: 'john@test.com',
    programme: 'Computer Science',
    organization: 'Tech Corp',
    position: 'Software Intern',
    duration: '3 months',
    hoursPerWeek: '40',
    supervisorName: 'Jane Smith',
    supervisorEmail: 'jane@techcorp.com',
    supervisorPhone: '12345678',
    description: 'A software engineering internship',
    academicYear: '2025-2026',
    isCurrent: true,
  };

  test('should create a submission with valid fields', async () => {
    const sub = await Submission.create(validSubmission);
    expect(sub.studentName).toBe('John Doe');
    expect(sub.studentId).toBe('S12345');
    expect(sub.organization).toBe('Tech Corp');
    expect(sub.position).toBe('Software Intern');
    expect(sub.status).toBe('Pending');
    expect(sub.teacherApproval).toBeNull();
    expect(sub.teacherMessage).toBe('');
    expect(sub._id).toBeDefined();
    expect(sub.submittedAt).toBeDefined();
  });

  test('should fail without required studentName', async () => {
    const { studentName, ...data } = validSubmission;
    await expect(Submission.create(data)).rejects.toThrow();
  });

  test('should fail without required studentId', async () => {
    const { studentId, ...data } = validSubmission;
    await expect(Submission.create(data)).rejects.toThrow();
  });

  test('should fail without required organization', async () => {
    const { organization, ...data } = validSubmission;
    await expect(Submission.create(data)).rejects.toThrow();
  });

  test('should fail without required position', async () => {
    const { position, ...data } = validSubmission;
    await expect(Submission.create(data)).rejects.toThrow();
  });

  test('should default status to Pending', async () => {
    const sub = await Submission.create(validSubmission);
    expect(sub.status).toBe('Pending');
  });

  test('should only accept valid status enum values', async () => {
    await expect(Submission.create({ ...validSubmission, status: 'Invalid' }))
      .rejects.toThrow();
  });

  test('should accept Pending, Approved, Rejected statuses', async () => {
    const s1 = await Submission.create({ ...validSubmission, studentId: 'S1', status: 'Pending' });
    const s2 = await Submission.create({ ...validSubmission, studentId: 'S2', status: 'Approved' });
    const s3 = await Submission.create({ ...validSubmission, studentId: 'S3', status: 'Rejected' });
    expect(s1.status).toBe('Pending');
    expect(s2.status).toBe('Approved');
    expect(s3.status).toBe('Rejected');
  });

  test('should only accept valid teacherApproval enum values', async () => {
    const sub = await Submission.create({ ...validSubmission, teacherApproval: 'approved' });
    expect(sub.teacherApproval).toBe('approved');

    const sub2 = await Submission.create({ ...validSubmission, studentId: 'S2', teacherApproval: 'rejected' });
    expect(sub2.teacherApproval).toBe('rejected');
  });

  test('should lowercase and trim studentEmail', async () => {
    const sub = await Submission.create({ ...validSubmission, studentEmail: '  JOHN@Test.COM  ' });
    expect(sub.studentEmail).toBe('john@test.com');
  });

  test('should trim studentName and organization', async () => {
    const sub = await Submission.create({
      ...validSubmission,
      studentName: '  John Doe  ',
      organization: '  Tech Corp  ',
    });
    expect(sub.studentName).toBe('John Doe');
    expect(sub.organization).toBe('Tech Corp');
  });

  test('should default optional fields', async () => {
    const minimal = {
      studentName: 'Min',
      studentId: 'S999',
      organization: 'Org',
      position: 'Pos',
    };
    const sub = await Submission.create(minimal);
    expect(sub.studentEmail).toBe('');
    expect(sub.programme).toBe('');
    expect(sub.duration).toBe('');
    expect(sub.hoursPerWeek).toBe('');
    expect(sub.supervisorName).toBe('');
    expect(sub.supervisorEmail).toBe('');
    expect(sub.supervisorPhone).toBe('');
    expect(sub.description).toBe('');
    expect(sub.academicYear).toBe('');
    expect(sub.isCurrent).toBe(true);
    expect(sub.validationChecklist).toEqual([]);
    expect(sub.uploadedFile).toBe('');
  });
});
