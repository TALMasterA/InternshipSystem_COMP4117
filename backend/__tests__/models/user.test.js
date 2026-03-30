/**
 * User Model Tests
 */

const mongoose = require('mongoose');
const User = require('../../models/User.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');

beforeAll(async () => await connectTestDB());
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

describe('User Model', () => {
  const validUser = {
    email: 'test@example.com',
    password: 'hashedpassword123',
    role: 'student',
    name: 'Test User',
  };

  test('should create a user with valid fields', async () => {
    const user = await User.create(validUser);
    expect(user.email).toBe('test@example.com');
    expect(user.password).toBe('hashedpassword123');
    expect(user.role).toBe('student');
    expect(user.name).toBe('Test User');
    expect(user._id).toBeDefined();
    expect(user.userId).toMatch(/^\d{8}$/);
    expect(user.createdAt).toBeDefined();
    expect(user.updatedAt).toBeDefined();
  });

  test('should auto-generate unique userId per user', async () => {
    const first = await User.create({ ...validUser, email: 'id1@test.com' });
    const second = await User.create({ ...validUser, email: 'id2@test.com' });

    expect(first.userId).toMatch(/^\d{8}$/);
    expect(second.userId).toMatch(/^\d{8}$/);
    expect(first.userId).not.toBe(second.userId);
  });

  test('should lowercase and trim email', async () => {
    const user = await User.create({ ...validUser, email: '  TEST@Example.COM  ' });
    expect(user.email).toBe('test@example.com');
  });

  test('should fail without required email', async () => {
    await expect(User.create({ password: 'abc', role: 'student' }))
      .rejects.toThrow();
  });

  test('should fail without required password', async () => {
    await expect(User.create({ email: 'a@b.com', role: 'student' }))
      .rejects.toThrow();
  });

  test('should fail without required role', async () => {
    await expect(User.create({ email: 'a@b.com', password: 'abc' }))
      .rejects.toThrow();
  });

  test('should only accept valid role enum values', async () => {
    await expect(User.create({ ...validUser, role: 'invalid' }))
      .rejects.toThrow();
  });

  test('should accept student, po, and admin roles', async () => {
    const student = await User.create({ email: 's@test.com', password: 'p', role: 'student' });
    const po = await User.create({ email: 'po@test.com', password: 'p', role: 'po' });
    const admin = await User.create({ email: 'a@test.com', password: 'p', role: 'admin' });
    expect(student.role).toBe('student');
    expect(po.role).toBe('po');
    expect(admin.role).toBe('admin');
  });

  test('should enforce unique email', async () => {
    await User.create(validUser);
    await expect(User.create(validUser)).rejects.toThrow();
  });

  test('should default name to empty string', async () => {
    const user = await User.create({ email: 'no-name@test.com', password: 'p', role: 'student' });
    expect(user.name).toBe('');
  });
});
