/**
 * POReviewDetails Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import POReviewDetails from '@/views/POReviewDetails.vue';
import { createApiUrl } from '@/config/api.js';

function createTestRouter(params = { id: 'abc123' }) {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/po-review-details/:id', component: POReviewDetails },
      { path: '/po-dashboard', component: { template: '<div>Dashboard</div>' } },
    ],
  });
}

const mockSubmission = {
  id: 'abc123',
  studentName: 'Alice Wang',
  studentId: 'S12345',
  programme: 'bsc-computing',
  organization: 'Tech Corp',
  website: 'techcorp.com',
  position: 'Software Intern',
  duration: '3 months',
  hoursPerWeek: '40',
  supervisorName: 'Dr. Smith',
  supervisorEmail: 'smith@corp.com',
  supervisorPhone: '12345678',
  description: 'Software development work',
  confirmNotStarted: true,
  confirmCompliance: true,
  status: 'Pending',
  teacherApproval: null,
  teacherMessage: '',
  submittedAt: '2025-01-15T00:00:00Z',
  uploadedFile: 'evidence.pdf',
};

describe('POReviewDetails Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    router = createTestRouter();
    await router.push('/po-review-details/abc123');
    await router.isReady();
  });

  // ─── Loading State ────────────────────────────────────────────────────────

  it('should show loading state initially', () => {
    let resolveLoad;
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(r => { resolveLoad = r; }));

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Loading');
  });

  // ─── Submission Details Display ───────────────────────────────────────────

  it('should display student details', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Alice Wang');
      expect(wrapper.text()).toContain('S12345');
      expect(wrapper.text()).toContain('HSWB Health and Social Wellness');
    });
  });

  it('should display internship details', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Tech Corp');
      expect(wrapper.text()).toContain('Software Intern');
      expect(wrapper.text()).toContain('3 months');
      expect(wrapper.text()).toContain('40');
    });
  });

  it('should display supervisor details', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Dr. Smith');
      expect(wrapper.text()).toContain('smith@corp.com');
      expect(wrapper.text()).toContain('12345678');
    });
  });

  it('should display description', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Software development work');
    });
  });

  it('should display declaration checkmarks', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const checkYes = wrapper.findAll('.check-yes');
      expect(checkYes.length).toBe(2);
    });
  });

  // ─── Decision Buttons ────────────────────────────────────────────────────

  it('should render Approve, Reject, and Pending buttons', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Approve');
      expect(wrapper.text()).toContain('Reject');
      expect(wrapper.text()).toContain('Pending');
    });
  });

  it('should update decision when Approve button is clicked', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Approve');
    });

    const approveBtn = wrapper.findAll('.btn-decision')[0];
    await approveBtn.trigger('click');
    expect(wrapper.vm.poDecision).toBe('approved');
  });

  it('should update decision when Reject button is clicked', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Reject');
    });

    const rejectBtn = wrapper.findAll('.btn-decision')[1];
    await rejectBtn.trigger('click');
    expect(wrapper.vm.poDecision).toBe('rejected');
  });

  // ─── Save Decision ──────────────────────────────────────────────────────

  it('should save approval decision successfully', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockSubmission })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, submission: { status: 'Approved' } }),
      });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Save Decision');
    });

    // Click approve then save
    const approveBtn = wrapper.findAll('.btn-decision')[0];
    await approveBtn.trigger('click');
    await wrapper.find('.btn-save').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Decision saved successfully');
    });
  });

  it('should require feedback when rejecting', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Reject');
    });

    // Click reject without providing feedback
    const rejectBtn = wrapper.findAll('.btn-decision')[1];
    await rejectBtn.trigger('click');
    await wrapper.find('.btn-save').trigger('click');

    expect(wrapper.text()).toContain('provide feedback');
  });

  it('should show error on save failure', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockSubmission })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: false }),
      });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Save Decision');
    });

    await wrapper.find('.btn-save').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Failed to save');
    });
  });

  it('should show network error on fetch failure', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockSubmission })
      .mockRejectedValueOnce(new Error('Network error'));

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Save Decision');
    });

    await wrapper.find('.btn-save').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Network error');
    });
  });

  // ─── Export Buttons ───────────────────────────────────────────────────────

  it('should render Export CSV and Export PDF buttons', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Export CSV');
      expect(wrapper.text()).toContain('Export PDF');
    });
  });

  // ─── Header ───────────────────────────────────────────────────────────────

  it('should render back link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });
    expect(wrapper.text()).toContain('Back to Queue');
  });

  // ─── Date Formatting ─────────────────────────────────────────────────────

  it('should format date correctly', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });
    expect(wrapper.vm.formatDate(null)).toBe('—');
    expect(wrapper.vm.formatDate('2025-01-15T00:00:00Z')).toContain('2025');
  });

  // ─── Previous Feedback ────────────────────────────────────────────────────

  it('should display previous feedback when available', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...mockSubmission,
        teacherMessage: 'Needs more detail on the role',
      }),
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Previous Feedback');
      expect(wrapper.text()).toContain('Needs more detail on the role');
    });
  });

  it('should render supporting document API download link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });
    const expectedHref = createApiUrl('/api/submission/abc123/download/supporting-file');

    await vi.waitFor(() => {
      const link = wrapper.find(`a[href="${expectedHref}"]`);
      expect(link.exists()).toBe(true);
    });
  });

  // ─── Navigation Bar ──────────────────────────────────────────────────────

  it('should display HKBU logo in navigation bar', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    const logo = wrapper.find('.nav-logo');
    expect(logo.exists()).toBe(true);
    expect(logo.attributes('src')).toBe('/hkbu-logo.png');
  });

  it('should display nav title as Health & Social Well-Being Internship', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    expect(wrapper.find('.nav-title').text()).toBe('Health & Social Well-Being Internship');
  });

  it('should display page title with student name and organization', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSubmission,
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.find('.page-title').text()).toContain('Alice Wang');
      expect(wrapper.find('.page-title').text()).toContain('Tech Corp');
    });
  });

  it('should display status banner with current status', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission, status: 'Pending' }),
    });

    const wrapper = mount(POReviewDetails, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.find('.status-banner').exists()).toBe(true);
      expect(wrapper.find('.status-banner .status-badge').text()).toBe('Pending');
    });
  });
});
