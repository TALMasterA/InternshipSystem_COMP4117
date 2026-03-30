/**
 * Auth Service Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { login } from '@/services/auth.service.js';

describe('Auth Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should return user data on successful login', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, role: 'student', email: 'test@test.com', name: 'Test', userId: '12345678' }),
    });

    const result = await login('test@test.com', 'password');
    expect(result.success).toBe(true);
    expect(result.role).toBe('student');
    expect(result.email).toBe('test@test.com');
    expect(result.userId).toBe('12345678');
  });

  it('should call fetch with correct params', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });

    await login('user@test.com', 'pass123');

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [url, opts] = globalThis.fetch.mock.calls[0];
    expect(opts.method).toBe('POST');
    expect(opts.headers['Content-Type']).toBe('application/json');
    const body = JSON.parse(opts.body);
    expect(body.email).toBe('user@test.com');
    expect(body.password).toBe('pass123');
  });

  it('should throw error on failed login', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Invalid credentials' }),
    });

    await expect(login('bad@test.com', 'wrong')).rejects.toThrow('Invalid credentials');
  });

  it('should throw generic error when no error message', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({}),
    });

    await expect(login('bad@test.com', 'wrong')).rejects.toThrow('Login failed');
  });
});
