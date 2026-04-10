/**
 * PODashboard Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import PODashboard from '@/views/PODashboard.vue';

vi.mock('@/store/auth.js', () => ({
  authStore: {
    email: 'po@test.com',
    name: 'PO User',
    role: 'po',
    isLoggedIn: true,
    isPO: true,
    isStudent: false,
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
      { path: '/po-dashboard', component: PODashboard },
      { path: '/po-dashboard-phase2', component: { template: '<div>Phase2</div>' } },
      { path: '/po-review-details/:id', component: { template: '<div>Review</div>' } },
      { path: '/admin', component: { template: '<div>Admin</div>' } },
      { path: '/login', component: { template: '<div>Login</div>' } },
    ],
  });
}

describe('PODashboard Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    authStore.role = 'po';
    router = createTestRouter();
    await router.push('/po-dashboard');
    await router.isReady();
  });

  // ─── Rendering ──────────────────────────────────────────────────────────

  it('should render the dashboard header', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026', '2024-2025'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Health & Social Well-Being Internship');
  });

  it('should render phase tabs', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Phase 1');
    expect(wrapper.text()).toContain('Phase 2');
  });

  it('should show logout link', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Logout');
  });

  // ─── Submissions Table ────────────────────────────────────────────────────

  it('should display submissions in a table', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            { id: '1', studentName: 'Alice Wang', studentId: 'S001', organization: 'Tech Corp', position: 'Intern', status: 'Pending', academicYear: '2025-2026' },
            { id: '2', studentName: 'Bob Lee', studentId: 'S002', organization: 'Big Corp', position: 'Analyst', status: 'Approved', academicYear: '2025-2026' },
          ],
          total: 2, page: 1, limit: 20, pages: 1,
        }),
      });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Alice Wang');
      expect(wrapper.text()).toContain('Bob Lee');
      expect(wrapper.text()).toContain('Tech Corp');
    });
  });

  it('should display status badges', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            { id: '1', student: 'Alice', studentId: 'S001', organization: 'Org', position: 'Pos', status: 'Pending', academicYear: '2025-2026' },
            { id: '2', student: 'Bob', studentId: 'S002', organization: 'Org', position: 'Pos', status: 'Approved', academicYear: '2025-2026' },
          ],
          total: 2, page: 1, limit: 20, pages: 1,
        }),
      });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Pending');
      expect(wrapper.text()).toContain('Approved');
    });
  });

  // ─── Filters ──────────────────────────────────────────────────────────────

  it('should render status filter', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    const selects = wrapper.findAll('select');
    expect(selects.length).toBeGreaterThanOrEqual(1);
  });

  // ─── Empty State ──────────────────────────────────────────────────────────

  it('should handle empty submissions list', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });
  });

  // ─── Error Handling ───────────────────────────────────────────────────────

  it('should handle fetch error gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });
  });

  // ─── Export Buttons ───────────────────────────────────────────────────────

  it('should render export buttons', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('PDF');
      expect(wrapper.text()).toContain('CSV');
    });
  });

  it('should delete submission for admin', async () => {
    authStore.role = 'admin';
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [{ id: '1', studentName: 'Alice', studentId: 'S001', organization: 'Org', position: 'Intern', status: 'Pending', academicYear: '2025-2026' }],
          total: 1, page: 1, limit: 20, pages: 1,
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [], total: 0, page: 1, limit: 20, pages: 1,
        }),
      });

    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(1);
    });

    await wrapper.vm.deleteSubmission('1');
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/submission/1'), expect.objectContaining({ method: 'DELETE' }));
  });

  it('should block delete for non-admin users', async () => {
    authStore.role = 'po';
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 1 }) });

    window.alert = vi.fn();

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    await wrapper.vm.deleteSubmission('1');

    expect(window.alert).toHaveBeenCalledWith('Only admin can delete submissions.');
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  // ─── Search ───────────────────────────────────────────────────────────────

  it('should render search input', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    const searchInput = wrapper.find('.filter-input');
    expect(searchInput.exists()).toBe(true);
    expect(searchInput.attributes('placeholder')).toContain('Search');
  });

  it('should pass search keyword to fetch', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });

    wrapper.vm.searchKeyword = 'Alice';
    await wrapper.vm.fetchSubmissions(1);

    const lastCall = globalThis.fetch.mock.calls[globalThis.fetch.mock.calls.length - 1][0];
    expect(lastCall).toContain('search=Alice');
  });

  // ─── Reviewed By Info ──────────────────────────────────────────────────────

  it('should show reviewed-by PO email for rejected submissions', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            { id: '1', studentName: 'Alice', studentId: 'S001', organization: 'Org', position: 'Pos', status: 'Rejected', academicYear: '2025-2026', reviewedByEmail: 'po@test.com' },
          ],
          total: 1, page: 1, limit: 20, pages: 1,
        }),
      });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Rejected');
      expect(wrapper.text()).toContain('by po@test.com');
    });
  });

  it('should show reviewed-by PO email for approved submissions', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            { id: '1', studentName: 'Bob', studentId: 'S002', organization: 'Org', position: 'Pos', status: 'Approved', academicYear: '2025-2026', reviewedByEmail: 'po@test.com' },
          ],
          total: 1, page: 1, limit: 20, pages: 1,
        }),
      });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Approved');
      expect(wrapper.text()).toContain('by po@test.com');
    });
  });

  it('should not show reviewed-by for pending submissions', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            { id: '1', studentName: 'Carol', studentId: 'S003', organization: 'Org', position: 'Pos', status: 'Pending', academicYear: '2025-2026', reviewedByEmail: '' },
          ],
          total: 1, page: 1, limit: 20, pages: 1,
        }),
      });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Pending');
    });

    expect(wrapper.find('.reviewed-by').exists()).toBe(false);
  });

  // ─── Summary Stats ────────────────────────────────────────────────────────

  it('should render summary stat cards', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: [
            { id: '1', studentName: 'A', studentId: 'S1', organization: 'O', position: 'P', status: 'Pending', academicYear: '2025-2026' },
            { id: '2', studentName: 'B', studentId: 'S2', organization: 'O', position: 'P', status: 'Approved', academicYear: '2025-2026' },
            { id: '3', studentName: 'C', studentId: 'S3', organization: 'O', position: 'P', status: 'Rejected', academicYear: '2025-2026' },
          ],
          total: 3, page: 1, limit: 20, pages: 1,
        }),
      });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });

    expect(wrapper.vm.pendingCount).toBe(1);
    expect(wrapper.vm.approvedCount).toBe(1);
    expect(wrapper.vm.rejectedCount).toBe(1);
    expect(wrapper.findAll('.stat-card').length).toBe(4);
  });

  // ─── Navigation ───────────────────────────────────────────────────────────

  it('should show admin panel link for admin role', async () => {
    authStore.role = 'admin';
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Admin Panel');
  });

  it('should not show admin panel link for PO role', async () => {
    authStore.role = 'po';
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    expect(wrapper.text()).not.toContain('Admin Panel');
  });

  // ─── Year Filter Population ────────────────────────────────────────────────

  it('should populate year filter from API', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026', '2024-2025'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.availableYears).toEqual(['2025-2026', '2024-2025']);
    });
  });

  // ─── Review Navigation ─────────────────────────────────────────────────────

  it('should navigate to review details on Review click', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    wrapper.vm.goToReviewDetails('abc123');

    await vi.waitFor(() => {
      expect(router.currentRoute.value.path).toBe('/po-review-details/abc123');
    });
  });

  // ─── Branding ──────────────────────────────────────────────────────────────

  it('should render HKBU logo in navigation bar', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    const logo = wrapper.find('.nav-logo');
    expect(logo.exists()).toBe(true);
    expect(logo.attributes('alt')).toBe('HKBU');
  });

  it('should render Submission Review Queue heading', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20, pages: 0 }) });

    const wrapper = mount(PODashboard, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Submission Review Queue');
  });
});
