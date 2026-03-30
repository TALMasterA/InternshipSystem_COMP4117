/**
 * Auth Store Tests
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { authStore } from '@/store/auth.js';

describe('Auth Store', () => {
  beforeEach(() => {
    authStore.logout();
  });

  it('should start as not logged in', () => {
    expect(authStore.isLoggedIn).toBe(false);
    expect(authStore.role).toBeNull();
    expect(authStore.email).toBeNull();
    expect(authStore.name).toBeNull();
    expect(authStore.userId).toBeNull();
  });

  it('should login and set state', () => {
    authStore.login('student', 'test@test.com', 'Test User', '12345678');

    expect(authStore.isLoggedIn).toBe(true);
    expect(authStore.role).toBe('student');
    expect(authStore.email).toBe('test@test.com');
    expect(authStore.name).toBe('Test User');
    expect(authStore.userId).toBe('12345678');
  });

  it('should detect student role', () => {
    authStore.login('student', 'test@test.com', 'Student');

    expect(authStore.isStudent).toBe(true);
    expect(authStore.isPO).toBe(false);
  });

  it('should detect PO role', () => {
    authStore.login('po', 'po@test.com', 'PO User');

    expect(authStore.isPO).toBe(true);
    expect(authStore.isStudent).toBe(false);
  });

  it('should detect admin as isPO', () => {
    authStore.login('admin', 'admin@test.com', 'Admin');

    expect(authStore.isPO).toBe(true);
    expect(authStore.isStudent).toBe(false);
  });

  it('should logout and clear state', () => {
    authStore.login('student', 'test@test.com', 'Test');
    authStore.logout();

    expect(authStore.isLoggedIn).toBe(false);
    expect(authStore.role).toBeNull();
    expect(authStore.email).toBeNull();
    expect(authStore.name).toBeNull();
  });

  it('should persist to sessionStorage on login', () => {
    authStore.login('po', 'po@test.com', 'PO', '22334455');

    const stored = JSON.parse(sessionStorage.getItem('internship_auth'));
    expect(stored.role).toBe('po');
    expect(stored.email).toBe('po@test.com');
    expect(stored.name).toBe('PO');
    expect(stored.userId).toBe('22334455');
  });

  it('should clear sessionStorage on logout', () => {
    authStore.login('student', 'test@test.com', 'Student');
    authStore.logout();

    const stored = sessionStorage.getItem('internship_auth');
    expect(stored).toBeNull();
  });

  it('should handle login without optional fields', () => {
    authStore.login('student');

    expect(authStore.isLoggedIn).toBe(true);
    expect(authStore.role).toBe('student');
    expect(authStore.email).toBeNull();
    expect(authStore.name).toBeNull();
    expect(authStore.userId).toBeNull();
  });
});
