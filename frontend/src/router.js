import { createRouter, createWebHistory } from 'vue-router';
import { authStore } from './store/auth.js';

// ─── View imports ─────────────────────────────────────────────────────────────
// All page-level components live in src/views/.
// Use lazy-loading (dynamic import) for routes that are not needed on initial load.

import Login               from './views/Login.vue';
import StudentDashboard    from './views/StudentDashboard.vue';
import PODashboard         from './views/PODashboard.vue';

const routes = [
  { path: '/', redirect: '/login' },

  // ─ Public ──────────────────────────────────────────────────────────────────
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { guest: true }, // redirects logged-in users away from this page
  },

  // ─ Student ─────────────────────────────────────────────────────────────────
  {
    path: '/student-dashboard',
    name: 'StudentDashboard',
    component: StudentDashboard,
    meta: { requiresAuth: true, roles: ['student'] },
  },
  {
    path: '/submission-form',
    name: 'SubmissionForm',
    component: () => import('./views/SubmissionForm.vue'),
    meta: { requiresAuth: true, roles: ['student'] },
  },
  {
    path: '/review-submission',
    name: 'ReviewSubmission',
    component: () => import('./views/ReviewSubmission.vue'),
    meta: { requiresAuth: true, roles: ['student'] },
  },
  {
    path: '/student-phase2-contract',
    name: 'StudentPhase2Contract',
    component: () => import('./views/StudentPhase2Contract.vue'),
    meta: { requiresAuth: true, roles: ['student'] },
  },

  // ─ Programme Office / Admin ─────────────────────────────────────────────────
  {
    path: '/po-dashboard',
    name: 'PODashboard',
    component: PODashboard,
    meta: { requiresAuth: true, roles: ['po', 'admin'] },
  },
  {
    path: '/po-dashboard-phase2',
    name: 'PODashboardPhase2',
    component: () => import('./views/PODashboardPhase2.vue'),
    meta: { requiresAuth: true, roles: ['po', 'admin'] },
  },
  {
    path: '/po-review-details/:id',
    name: 'POReviewDetails',
    component: () => import('./views/POReviewDetails.vue'),
    meta: { requiresAuth: true, roles: ['po', 'admin'] },
  },
  {
    path: '/po-review-details-phase2/:id',
    name: 'POReviewDetailsPhase2',
    component: () => import('./views/POReviewDetailsPhase2.vue'),
    meta: { requiresAuth: true, roles: ['po', 'admin'] },
  },

  // ─ Admin ───────────────────────────────────────────────────────────────────
  {
    path: '/admin',
    name: 'AdminPanel',
    component: () => import('./views/AdminPanel.vue'),
    meta: { requiresAuth: true, roles: ['admin'] },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// ─── Navigation Guards ────────────────────────────────────────────────────────

router.beforeEach((to, _from, next) => {
  const { isLoggedIn, role } = authStore;

  // Redirect logged-in users away from the login page
  if (to.meta.guest && isLoggedIn) {
    return next(role === 'student' ? '/student-dashboard' : '/po-dashboard');
  }

  // Redirect unauthenticated users to login
  if (to.meta.requiresAuth && !isLoggedIn) {
    return next('/login');
  }

  // Redirect users who lack the required role
  if (to.meta.roles && !to.meta.roles.includes(role)) {
    return next(role === 'student' ? '/student-dashboard' : '/po-dashboard');
  }

  next();
});

export default router;
