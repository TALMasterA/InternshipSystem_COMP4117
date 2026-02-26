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
    fileName: 'contract_alice.pdf',
    fileUrl: '/uploads/contracts/contract_alice.pdf',
    status: 'Pending Review',
  },
  {
    id: '2',
    studentName: 'Bob Lee',
    studentId: 'S002',
    fileName: 'contract_bob.pdf',
    fileUrl: '/uploads/contracts/contract_bob.pdf',
    status: 'Approved',
  },
  {
    id: '3',
    studentName: 'Charlie Chen',
    studentId: 'S003',
    fileName: 'contract_charlie.pdf',
    fileUrl: '/uploads/contracts/contract_charlie.pdf',
    status: 'Rejected',
  },
];

describe('PODashboardPhase2 Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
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

    expect(wrapper.text()).toContain('Internship Submissions');
    expect(wrapper.text()).toContain('Review Queue');
  });

  it('should render phase tabs with Phase 2 active', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Phase 1');
    expect(wrapper.text()).toContain('Phase 2');
    expect(wrapper.find('.tab-active').text()).toContain('Phase 2');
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

  it('should display contract file names', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('contract_alice.pdf');
      expect(wrapper.text()).toContain('contract_bob.pdf');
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
      expect(wrapper.text()).toContain('Pending Review');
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

  it('should remove submission from list when deleted', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [...mockContracts],
    });

    window.confirm = vi.fn().mockReturnValue(true);
    window.alert = vi.fn();

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    wrapper.vm.deleteSubmission('1');
    expect(wrapper.vm.submissions.length).toBe(2);
    expect(wrapper.vm.submissions.find(s => s.id === '1')).toBeUndefined();
  });

  it('should not delete when user cancels confirmation', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [...mockContracts],
    });

    window.confirm = vi.fn().mockReturnValue(false);

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.submissions.length).toBe(3);
    });

    wrapper.vm.deleteSubmission('1');
    expect(wrapper.vm.submissions.length).toBe(3);
  });

  // ─── Tab Switching ────────────────────────────────────────────────────────

  it('should switch to Phase 1 tab', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockContracts,
    });

    const wrapper = mount(PODashboardPhase2, { global: { plugins: [router] } });

    wrapper.vm.switchTab('phase1');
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

    expect(wrapper.text()).toContain('Student Name');
    expect(wrapper.text()).toContain('Student ID');
    expect(wrapper.text()).toContain('Contract File');
    expect(wrapper.text()).toContain('Status');
    expect(wrapper.text()).toContain('Actions');
  });
});
