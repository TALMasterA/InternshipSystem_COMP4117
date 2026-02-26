/**
 * Router Tests — Navigation Guards
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createRouter, createWebHistory } from 'vue-router';

// Mock auth store with different states
const mockAuthStore = {
  isLoggedIn: false,
  role: null,
};

vi.mock('@/store/auth.js', () => ({
  authStore: mockAuthStore,
}));

function createTestRouter() {
  const DummyComponent = { template: '<div />' };

  const routes = [
    { path: '/', redirect: '/login' },
    { path: '/login', name: 'Login', component: DummyComponent, meta: { guest: true } },
    { path: '/student-dashboard', name: 'StudentDashboard', component: DummyComponent, meta: { requiresAuth: true, roles: ['student'] } },
    { path: '/submission-form', name: 'SubmissionForm', component: DummyComponent, meta: { requiresAuth: true, roles: ['student'] } },
    { path: '/po-dashboard', name: 'PODashboard', component: DummyComponent, meta: { requiresAuth: true, roles: ['po', 'admin'] } },
    { path: '/admin', name: 'AdminPanel', component: DummyComponent, meta: { requiresAuth: true, roles: ['admin'] } },
  ];

  const router = createRouter({
    history: createWebHistory(),
    routes,
  });

  // Navigation guard similar to the real one
  router.beforeEach((to, _from, next) => {
    const { isLoggedIn, role } = mockAuthStore;

    if (to.meta.guest && isLoggedIn) {
      return next(role === 'student' ? '/student-dashboard' : '/po-dashboard');
    }
    if (to.meta.requiresAuth && !isLoggedIn) {
      return next('/login');
    }
    if (to.meta.roles && !to.meta.roles.includes(role)) {
      return next(role === 'student' ? '/student-dashboard' : '/po-dashboard');
    }
    next();
  });

  return router;
}

describe('Router Navigation Guards', () => {
  beforeEach(() => {
    mockAuthStore.isLoggedIn = false;
    mockAuthStore.role = null;
  });

  it('should redirect / to /login', async () => {
    const router = createTestRouter();
    await router.push('/');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/login');
  });

  it('should redirect unauthenticated users to /login from protected routes', async () => {
    const router = createTestRouter();
    await router.push('/student-dashboard');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/login');
  });

  it('should allow authenticated students to access student dashboard', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'student';

    const router = createTestRouter();
    await router.push('/student-dashboard');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/student-dashboard');
  });

  it('should redirect logged-in student away from login', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'student';

    const router = createTestRouter();
    await router.push('/login');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/student-dashboard');
  });

  it('should redirect logged-in PO away from login to po-dashboard', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'po';

    const router = createTestRouter();
    await router.push('/login');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/po-dashboard');
  });

  it('should redirect student trying to access PO dashboard', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'student';

    const router = createTestRouter();
    await router.push('/po-dashboard');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/student-dashboard');
  });

  it('should redirect PO trying to access student dashboard', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'po';

    const router = createTestRouter();
    await router.push('/student-dashboard');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/po-dashboard');
  });

  it('should allow admin to access PO dashboard', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'admin';

    const router = createTestRouter();
    await router.push('/po-dashboard');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/po-dashboard');
  });

  it('should allow admin to access admin panel', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'admin';

    const router = createTestRouter();
    await router.push('/admin');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/admin');
  });

  it('should redirect PO from admin panel to po-dashboard', async () => {
    mockAuthStore.isLoggedIn = true;
    mockAuthStore.role = 'po';

    const router = createTestRouter();
    await router.push('/admin');
    await router.isReady();
    expect(router.currentRoute.value.path).toBe('/po-dashboard');
  });
});
