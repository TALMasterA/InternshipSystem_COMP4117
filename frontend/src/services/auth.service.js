/**
 * Auth Service
 * Handles all authentication-related API calls.
 */

import { createApiUrl } from '@/config/api.js';

/**
 * Log in a user with email and password.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ success: boolean, role: string, email: string, name: string, userId: string }>}
 */
export async function login(email, password) {
  const response = await fetch(createApiUrl('/api/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Login failed');
  }

  return data;
}
