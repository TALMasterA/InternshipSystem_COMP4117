/**
 * Auth Routes Tests
 *
 * Tests for:
 *   POST /api/login
 *   GET  /api/users
 *   POST /api/users
 *   DELETE /api/users/:id
 */

const request = require('supertest');
const bcrypt = require('bcrypt');
const User = require('../../models/User.js');
const { connectTestDB, closeTestDB, clearTestDB } = require('../setup.js');
const createTestApp = require('../app.js');

let app;

beforeAll(async () => {
  await connectTestDB();
  app = createTestApp();
});
afterEach(async () => await clearTestDB());
afterAll(async () => await closeTestDB());

describe('POST /api/login', () => {
  beforeEach(async () => {
    const hashed = await bcrypt.hash('password123', 10);
    await User.create({
      email: 'student@test.com',
      password: hashed,
      role: 'student',
      name: 'Test Student',
    });
  });

  test('should login successfully with valid credentials', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'student@test.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.role).toBe('student');
    expect(res.body.name).toBe('Test Student');
    expect(res.body.email).toBe('student@test.com');
    expect(res.body.userId).toMatch(/^\d{8}$/);
  });

  test('should return 400 if email is missing', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email/i);
  });

  test('should return 400 if password is missing', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'student@test.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/password/i);
  });

  test('should return 401 for non-existent user', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'nobody@test.com', password: 'password123' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });

  test('should return 401 for wrong password', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'student@test.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });

  test('should login with case-insensitive email', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'STUDENT@TEST.COM', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('should auto-upgrade plaintext passwords on login', async () => {
    // Insert a user with plaintext password directly
    await User.create({
      email: 'plain@test.com',
      password: 'myplainpass',
      role: 'po',
      name: 'Plain User',
    });

    const res = await request(app)
      .post('/api/login')
      .send({ email: 'plain@test.com', password: 'myplainpass' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify password was upgraded to bcrypt
    const user = await User.findOne({ email: 'plain@test.com' });
    expect(user.password.startsWith('$2')).toBe(true);
  });
});

describe('GET /api/users', () => {
  beforeEach(async () => {
    await User.create([
      { email: 'a@test.com', password: 'hash1', role: 'student', name: 'A' },
      { email: 'b@test.com', password: 'hash2', role: 'po', name: 'B' },
      { email: 'c@test.com', password: 'hash3', role: 'admin', name: 'C' },
    ]);
  });

  test('should return all users without passwords', async () => {
    const res = await request(app).get('/api/users');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[0].password).toBeUndefined();
    expect(res.body[0].id).toBeDefined();
    expect(res.body[0].email).toBeDefined();
    expect(res.body[0].role).toBeDefined();
    expect(res.body[0].userId).toMatch(/^\d{8}$/);
  });

  test('should return users sorted by _id', async () => {
    const res = await request(app).get('/api/users');

    expect(res.status).toBe(200);
    const emails = res.body.map((u) => u.email);
    expect(emails).toEqual(['a@test.com', 'b@test.com', 'c@test.com']);
  });
});

describe('POST /api/users', () => {
  test('should create a new user', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ email: 'new@test.com', password: 'pass123', role: 'student', name: 'New User' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('new@test.com');
    expect(res.body.user.role).toBe('student');
    expect(res.body.user.name).toBe('New User');
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.userId).toMatch(/^\d{8}$/);
  });

  test('should create a new user with provided 8-digit userId', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ email: 'manualid@test.com', password: 'pass123', role: 'admin', name: 'Manual ID', userId: '12345678' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.userId).toBe('12345678');
  });

  test('should return 400 for invalid provided userId format', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ email: 'badid@test.com', password: 'pass123', role: 'student', userId: 'A123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/userId/i);
  });

  test('should return 409 for duplicate provided userId', async () => {
    await request(app)
      .post('/api/users')
      .send({ email: 'existingid@test.com', password: 'pass123', role: 'student', userId: '23456789' });

    const res = await request(app)
      .post('/api/users')
      .send({ email: 'dup-userid@test.com', password: 'pass123', role: 'po', userId: '23456789' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/userId/i);
  });

  test('should assign unique 8-digit IDs to created users', async () => {
    const first = await request(app)
      .post('/api/users')
      .send({ email: 'unique1@test.com', password: 'pass123', role: 'student', name: 'Unique One' });

    const second = await request(app)
      .post('/api/users')
      .send({ email: 'unique2@test.com', password: 'pass123', role: 'po', name: 'Unique Two' });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.user.userId).toMatch(/^\d{8}$/);
    expect(second.body.user.userId).toMatch(/^\d{8}$/);
    expect(first.body.user.userId).not.toBe(second.body.user.userId);
  });

  test('should hash the password', async () => {
    await request(app)
      .post('/api/users')
      .send({ email: 'hashed@test.com', password: 'plaintext', role: 'po' });

    const user = await User.findOne({ email: 'hashed@test.com' });
    expect(user.password).not.toBe('plaintext');
    expect(user.password.startsWith('$2')).toBe(true);
  });

  test('should return 400 if email is missing', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ password: 'pass', role: 'student' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('should return 400 if password is missing', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ email: 'x@test.com', role: 'student' });

    expect(res.status).toBe(400);
  });

  test('should return 400 if role is missing', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ email: 'x@test.com', password: 'pass' });

    expect(res.status).toBe(400);
  });

  test('should return 409 for duplicate email', async () => {
    await User.create({ email: 'dup@test.com', password: 'p', role: 'student' });

    const res = await request(app)
      .post('/api/users')
      .send({ email: 'dup@test.com', password: 'pass', role: 'po' });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });
});

describe('DELETE /api/users/:id', () => {
  test('should delete an existing user', async () => {
    const user = await User.create({ email: 'del@test.com', password: 'p', role: 'student' });

    const res = await request(app).delete(`/api/users/${user._id}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify user is gone
    const found = await User.findById(user._id);
    expect(found).toBeNull();
  });

  test('should return 404 for non-existent user', async () => {
    const fakeId = '507f1f77bcf86cd799439011';
    const res = await request(app).delete(`/api/users/${fakeId}`);
    expect(res.status).toBe(404);
  });
});

describe('POST /api/users - Enrollment Email', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test('should return emailSent: false when SMTP is not configured', async () => {
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    const res = await request(app)
      .post('/api/users')
      .send({ email: 'nosmtp@test.com', password: 'pass123', role: 'student', name: 'No SMTP User' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.emailSent).toBe(false);
    expect(res.body.user.email).toBe('nosmtp@test.com');
  });

  test('should still create user even if SMTP is not configured', async () => {
    delete process.env.SMTP_HOST;

    const res = await request(app)
      .post('/api/users')
      .send({ email: 'created@test.com', password: 'pass123', role: 'student', name: 'Created User' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const user = await User.findOne({ email: 'created@test.com' });
    expect(user).not.toBeNull();
    expect(user.name).toBe('Created User');
  });

  test('should include emailSent field in response', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ email: 'emailfield@test.com', password: 'pass123', role: 'po', name: 'Email Field User' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('emailSent');
    expect(typeof res.body.emailSent).toBe('boolean');
  });
});
