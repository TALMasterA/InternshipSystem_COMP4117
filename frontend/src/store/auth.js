/**
 * Auth Store
 *
 * A lightweight reactive auth store using Vue's reactivity system.
 * Persists user session to sessionStorage so the state survives page
 * refreshes within the same browser tab, but is cleared when the tab closes.
 *
 * Usage in components:
 *   import { authStore } from '@/store/auth.js'
 *   authStore.role        // 'student' | 'po' | 'admin' | null
 *   authStore.isLoggedIn  // boolean
 *   authStore.login(role)
 *   authStore.logout()
 */

import { reactive } from 'vue';

const SESSION_KEY = 'internship_auth';

// Rehydrate from sessionStorage on app load
function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {
    // Ignore parse errors
  }
  return { role: null, email: null, name: null, userId: null };
}

function saveSession(data) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch (_) {
    // Ignore quota errors
  }
}

const _state = loadSession();

export const authStore = reactive({
  /** Current user role: 'student' | 'po' | 'admin' | null */
  role:  _state.role  || null,
  /** Logged-in user's email address */
  email: _state.email || null,
  /** Logged-in user's display name */
  name:  _state.name  || null,
  /** Logged-in user's unique 8-digit account ID */
  userId: _state.userId || null,

  /** True when a user is authenticated */
  get isLoggedIn() {
    return this.role !== null;
  },

  /** True when the user is a Programme Officer or Admin */
  get isPO() {
    return this.role === 'po' || this.role === 'admin';
  },

  /** True when the user is a student */
  get isStudent() {
    return this.role === 'student';
  },

  /**
   * Call after a successful login API response.
   * @param {string} role  - The role returned by the server
   * @param {string} email - The user's email address
   * @param {string} name  - The user's display name
   * @param {string} userId - The user's unique 8-digit account ID
   */
  login(role, email, name, userId) {
    this.role  = role;
    this.email = email  || null;
    this.name  = name   || null;
    this.userId = userId || null;
    saveSession({ role, email: this.email, name: this.name, userId: this.userId });
  },

  /**
   * Clear auth state and session storage.
   */
  logout() {
    this.role  = null;
    this.email = null;
    this.name  = null;
    this.userId = null;
    sessionStorage.removeItem(SESSION_KEY);
  },
});
