/**
 * StudentDashboard Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import StudentDashboard from '@/views/StudentDashboard.vue';

vi.mock('@/store/auth.js', () => ({
  authStore: {
    email: 'student@test.com',
    name: 'Test Student',
    userId: '87654321',
    role: 'student',
    isLoggedIn: true,
    isPO: false,
    isStudent: true,
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

import { authStore } from '@/store/auth.js';

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/student-dashboard', component: StudentDashboard },
      { path: '/submission-form', component: { template: '<div>Form</div>' } },
      { path: '/login', component: { template: '<div>Login</div>' } },
      { path: '/student-phase2-contract', component: { template: '<div>Phase2</div>' } },
    ],
  });
}

describe('StudentDashboard Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    router = createTestRouter();
    await router.push('/student-dashboard');
    await router.isReady();
  });

  // ─── No Submission State ──────────────────────────────────────────────────

  it('should show no-submission message when student has no submissions', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], total: 0 }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('You have not submitted');
    });
  });

  it('should show Start Application button when no submission exists', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], total: 0 }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Start Application');
    });
  });

  // ─── Submission Exists State ──────────────────────────────────────────────

  it('should display submission details when a submission exists', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1',
          studentName: 'Test Student',
          studentId: 'S12345',
          organization: 'Tech Corp',
          position: 'Software Intern',
          status: 'Pending',
          academicYear: '2025-2026',
          duration: '3 months',
          programme: 'CS',
          submittedAt: '2025-01-15T00:00:00Z',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('My Internship Submission');
      expect(wrapper.text()).toContain('Tech Corp');
      expect(wrapper.text()).toContain('87654321');
    });
  });

  it('should show pending status message', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending', academicYear: '2025-2026',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('under review');
    });
  });

  it('should show approved status message', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Approved', academicYear: '2025-2026',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('approved');
    });
  });

  it('should display readable programme name for stored programme code', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending', academicYear: '2025-2026',
          programme: 'bsc-computing',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('HSWB Health and Social Wellness');
    });
  });

  it('should show rejection alert when status is Rejected', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Rejected', teacherMessage: 'Missing documentation',
          academicYear: '2025-2026',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Rejected');
      expect(wrapper.text()).toContain('Missing documentation');
    });
  });

  // ─── Progress Steps ───────────────────────────────────────────────────────

  it('should show progress steps when submission exists', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending', academicYear: '2025-2026',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Step 1');
      expect(wrapper.text()).toContain('Step 2');
      expect(wrapper.text()).toContain('Step 3');
    });
  });

  // ─── Programme Office Note ────────────────────────────────────────────────

  it('should show PO note section', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending', academicYear: '2025-2026',
          teacherMessage: 'Please update your description.',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Programme Office Note');
      expect(wrapper.text()).toContain('Please update your description');
    });
  });

  it('should show default message when no PO note', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending', academicYear: '2025-2026',
        }],
        total: 1,
      }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('No message from the Programme Office');
    });
  });

  // ─── Loading State ────────────────────────────────────────────────────────

  it('should show loading state initially', () => {
    let resolveSubmit;
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(r => { resolveSubmit = r; }));

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Loading');
  });

  // ─── Error Handling ───────────────────────────────────────────────────────

  it('should handle fetch error gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });
  });

  // ─── Header ───────────────────────────────────────────────────────────────

  it('should display header with title', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], total: 0 }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('My Internship Submission');
  });

  it('should show persisted user ID in header', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], total: 0 }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('87654321');
    });
  });

  it('should show logout link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], total: 0 }),
    });

    const wrapper = mount(StudentDashboard, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Logout');
  });
});
