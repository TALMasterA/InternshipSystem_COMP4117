/**
 * ReviewSubmission Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import ReviewSubmission from '@/views/ReviewSubmission.vue';

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/review-submission', component: ReviewSubmission },
      { path: '/student-dashboard', component: { template: '<div>Dashboard</div>' } },
      { path: '/submission-form', component: { template: '<div>Form</div>' } },
      { path: '/student-phase2-contract', component: { template: '<div>Phase2</div>' } },
    ],
  });
}

describe('ReviewSubmission Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    router = createTestRouter();
    await router.push('/review-submission');
    await router.isReady();
  });

  // ─── Loading State ────────────────────────────────────────────────────────

  it('should show loading state initially', () => {
    let resolveSubmissions;
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(r => { resolveSubmissions = r; }));

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Loading');
  });

  // ─── No Submission State ──────────────────────────────────────────────────

  it('should show no submission message when none found', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ([]),
    });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('No Submission Found');
    });
  });

  it('should show Submit Application button when no submission', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ([]),
    });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Submit Application');
    });
  });

  // ─── Submission Details ───────────────────────────────────────────────────

  it('should display submission details when data is loaded', async () => {
    const mockSubmission = {
      id: '1',
      studentName: 'John Doe',
      studentId: 'S12345',
      organization: 'Tech Corp',
      position: 'Software Intern',
      duration: '3 months',
      status: 'Pending',
      submittedAt: '2025-01-15T00:00:00Z',
    };

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ id: '1' }] })
      .mockResolvedValueOnce({ ok: true, json: async () => mockSubmission });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('John Doe');
      expect(wrapper.text()).toContain('S12345');
      expect(wrapper.text()).toContain('Tech Corp');
      expect(wrapper.text()).toContain('Software Intern');
    });
  });

  // ─── Status Banners ──────────────────────────────────────────────────────

  it('should show pending status banner', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ id: '1' }] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending',
        }),
      });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Pending');
      expect(wrapper.find('.banner-pending').exists()).toBe(true);
    });
  });

  it('should show approved status banner with next step', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ id: '1' }] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Approved',
        }),
      });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Approved');
      expect(wrapper.find('.banner-approved').exists()).toBe(true);
      expect(wrapper.text()).toContain('Proceed to Phase 2');
    });
  });

  it('should show rejected status banner with resubmit option', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ id: '1' }] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Rejected',
          teacherMessage: 'Needs more info',
        }),
      });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Rejected');
      expect(wrapper.find('.banner-rejected').exists()).toBe(true);
      expect(wrapper.text()).toContain('Needs more info');
      expect(wrapper.text()).toContain('Resubmit');
    });
  });

  // ─── Header ───────────────────────────────────────────────────────────────

  it('should render header with back link', () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Review Submission');
    expect(wrapper.text()).toContain('Back to Dashboard');
  });

  // ─── Date Formatting ─────────────────────────────────────────────────────

  it('should format date correctly', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [{ id: '1' }] })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '1', studentName: 'Test', studentId: 'S1',
          organization: 'Org', position: 'Pos',
          status: 'Pending',
          submittedAt: '2025-01-15T00:00:00Z',
        }),
      });

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      // Should contain formatted date
      expect(wrapper.text()).toContain('2025');
    });
  });

  it('should handle missing date gracefully', () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });
    expect(wrapper.vm.formatDate(null)).toBe('—');
    expect(wrapper.vm.formatDate('')).toBe('—');
  });

  // ─── Error Handling ───────────────────────────────────────────────────────

  it('should handle API errors gracefully', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('API Error'));

    const wrapper = mount(ReviewSubmission, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.vm.loading).toBe(false);
    });
  });
});
