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
  return { role: null };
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
  role: _state.role || null,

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
   * @param {string} role - The role returned by the server
   */
  login(role) {
    this.role = role;
    saveSession({ role });
  },

  /**
   * Clear auth state and session storage.
   */
  logout() {
    this.role = null;
    sessionStorage.removeItem(SESSION_KEY);
  },
});
