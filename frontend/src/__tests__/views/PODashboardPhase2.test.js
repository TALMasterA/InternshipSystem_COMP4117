/**
 * PODashboardPhase2 Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import PODashboardPhase2 from '@/views/PODashboardPhase2.vue';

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
      { path: '/po-dashboard-phase2', component: PODashboardPhase2 },
      { path: '/po-dashboard', component: { template: '<div>Phase1</div>' } },
      { path: '/po-review-details/:id', component: { template: '<div>Review</div>' } },
      { path: '/login', component: { template: '<div>Login</div>' } },
    ],
  });
}

const mockContracts = [
  {
    id: '1',
    studentName: 'Alice Wang',
    studentId: 'S001',
    organization: 'Hospital A',
    position: 'Health Intern',
    academicYear: '2025-2026',
    phase2Status: 'Submitted',
  },
  {
    id: '2',
    studentName: 'Bob Lee',
    studentId: 'S002',
    organization: 'Clinic B',
    position: 'Data Assistant',
    academicYear: '2025-2026',
    phase2Status: 'Approved',
  },
  {
    id: '3',
    studentName: 'Charlie Chen',
    studentId: 'S003',
    organization: 'Lab C',
    position: 'Research Intern',
    academicYear: '2024-2025',
    phase2Status: 'Rejected',
  },
];

describe('PODashboardPhase2 Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    authStore.role = 'po';
    router = createTestRouter();
    await router.push('/po-dashboard-phase2');
    await router.isReady();
  });

  // ─── Rendering ──────────────────────────────────────────────────────────

  it('should render the dashboard header', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Health & Social Well-Being Internship');
    expect(wrapper.text()).toContain('Submission Review Queue');
  });

  it('should render phase tabs with Phase 2 active', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Phase 1');
    expect(wrapper.text()).toContain('Phase 2');
    expect(wrapper.find('button.tab-active').text()).toContain('Phase 2');
  });

  // ─── Contracts Table ──────────────────────────────────────────────────────

  it('should display contracts in a table', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Alice Wang');
      expect(wrapper.text()).toContain('Bob Lee');
      expect(wrapper.text()).toContain('Charlie Chen');
    });
  });

  it('should display organization and position details', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Hospital A');
      expect(wrapper.text()).toContain('Data Assistant');
    });
  });

  it('should display student IDs', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('S001');
      expect(wrapper.text()).toContain('S002');
    });
  });

  // ─── Status Badges ────────────────────────────────────────────────────────

  it('should display status badges', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Submitted');
      expect(wrapper.text()).toContain('Approved');
      expect(wrapper.text()).toContain('Rejected');
    });
  });

  // ─── Filtering ────────────────────────────────────────────────────────────

  it('should filter submissions by status', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    // Filter by approved
    wrapper.vm.selectedStatus = 'approved';
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.filteredSubmissions.length).toBe(1);
    expect(wrapper.vm.filteredSubmissions[0].studentName).toBe('Bob Lee');
  });

  it('should show all submissions when filter is empty', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    wrapper.vm.selectedStatus = '';
    expect(wrapper.vm.filteredSubmissions.length).toBe(3);
  });

  it('should render status filter select', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    const select = wrapper.find('select');
    expect(select.exists()).toBe(true);

    const options = select.findAll('option');
    expect(options.length).toBe(4); // All, Pending, Approved, Rejected
  });

  // ─── Review Button ────────────────────────────────────────────────────────

  it('should render Review buttons for each submission', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const reviewBtns = wrapper.findAll('.btn-review');
      expect(reviewBtns.length).toBe(3);
    });
  });

  // ─── Delete Submission ────────────────────────────────────────────────────

  it('should call delete API when deleting a submission', async () => {
    authStore.role = 'admin';
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [...mockContracts], total: 3, page: 1, pages: 1 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [...mockContracts], total: 3, page: 1, pages: 1 }) });

    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    await wrapper.vm.deleteSubmission('1');
    expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/submission/1'), expect.objectContaining({ method: 'DELETE' }));
    expect(window.alert).toHaveBeenCalledWith('Submission deleted');
  });

  it('should block delete for non-admin users', async () => {
    authStore.role = 'po';
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [...mockContracts], total: 3, page: 1, pages: 1 }) });

    window.alert = vi.fn();

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    await wrapper.vm.deleteSubmission('1');
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(window.alert).toHaveBeenCalledWith('Only admin can delete submissions.');
  });

  it('should not delete when user cancels confirmation', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2025-2026'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [...mockContracts], total: 3, page: 1, pages: 1 }) });

    window.confirm = vi.fn().mockReturnValue(false);

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    await wrapper.vm.deleteSubmission('1');
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  // ─── Tab Switching ────────────────────────────────────────────────────────

  it('should switch to Phase 1 tab', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await wrapper.vm.switchTab('phase1');
    // Should navigate to po-dashboard
    expect(router.currentRoute.value.path).toBe('/po-dashboard');
  });

  // ─── Empty State ──────────────────────────────────────────────────────────

  it('should handle empty contracts list', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(0);
    });
  });

  // ─── Error Handling ───────────────────────────────────────────────────────

  it('should handle API error gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(0);
    });
  });

  // ─── Logout ───────────────────────────────────────────────────────────────

  it('should show Logout link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Logout');
  });

  // ─── Table Headers ────────────────────────────────────────────────────────

  it('should render table headers', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });

    expect(wrapper.text()).toContain('Student');
    expect(wrapper.text()).toContain('Year');
    expect(wrapper.text()).toContain('Organization / Position');
    expect(wrapper.text()).toContain('Status');
    expect(wrapper.text()).toContain('Actions');
  });

  // ─── Logo & Heading ───────────────────────────────────────────────────────

  it('should display HKBU logo in navigation bar', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    const logo = wrapper.find('.nav-logo');
    expect(logo.exists()).toBe(true);
    expect(logo.attributes('src')).toBe('/hkbu-logo.png');
  });

  it('should display page heading as Submission Review Queue', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    expect(wrapper.find('.page-title').text()).toBe('Submission Review Queue');
  });

  // ─── Stat Cards ───────────────────────────────────────────────────────────

  it('should display stat cards with correct counts', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    expect(wrapper.vm.submittedCount).toBe(1);
    expect(wrapper.vm.approvedCount).toBe(1);
    expect(wrapper.vm.rejectedCount).toBe(1);

    const cards = wrapper.findAll('.stat-card');
    expect(cards.length).toBe(4);
  });

  // ─── Year Filter ──────────────────────────────────────────────────────────

  it('should populate year filter from API', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ['2024-2025', '2025-2026'] })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: mockContracts, total: 3, page: 1, pages: 1 }) });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.availableYears.length).toBe(2);
    });

    expect(wrapper.vm.availableYears).toContain('2024-2025');
    expect(wrapper.vm.availableYears).toContain('2025-2026');
  });

  // ─── Student name fallback ────────────────────────────────────────────────

  it('should display student name from "student" field when "studentName" is absent', async () => {
    const apiContracts = [
      {
        id: '10',
        student: 'Fallback Name',
        studentId: 'S010',
        organization: 'Org X',
        position: 'Intern',
        academicYear: '2025-2026',
        phase2Status: 'Submitted',
      },
    ];

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => apiContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(1);
    });

    expect(wrapper.text()).toContain('Fallback Name');
  });
});
