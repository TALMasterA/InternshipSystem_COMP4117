/**
 * POReviewDetailsPhase2 Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import POReviewDetailsPhase2 from '@/views/POReviewDetailsPhase2.vue';
import { createApiUrl } from '@/config/api.js';

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/po-review-phase2/:id', component: POReviewDetailsPhase2 },
      { path: '/po-dashboard-phase2', component: { template: '<div>Phase2 Dashboard</div>' } },
    ],
  });
}

const mockSubmission = {
  id: 'phase2-123',
  studentName: 'Chan Tai Man',
  studentId: 'S90001',
  organization: 'Future Tech',
  position: 'Data Intern',
  status: 'Approved',
  submittedAt: '2025-01-01T00:00:00Z',
  phase2SubmittedAt: '2025-03-01T00:00:00Z',
  phase2Status: 'Submitted',
  phase2Message: '',
  phase2UploadedFile: 'azure:agreement-final.pdf',
};

describe('POReviewDetailsPhase2 Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    router = createTestRouter();
    await router.push('/po-review-phase2/phase2-123');
    await router.isReady();
  });

  it('should render HKBU logo in nav bar', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const logo = wrapper.find('.nav-logo');
      expect(logo.exists()).toBe(true);
      expect(logo.attributes('src')).toBe('/hkbu-logo.png');
    });
  });

  it('should render nav title', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.find('.nav-title').text()).toBe('Health & Social Well-Being Internship');
    });
  });

  it('should render page title with student name and organization', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const title = wrapper.find('.page-title');
      expect(title.exists()).toBe(true);
      expect(title.text()).toContain('Review Phase 2');
      expect(title.text()).toContain('Chan Tai Man');
      expect(title.text()).toContain('Future Tech');
    });
  });

  it('should render status banner with phase 2 status', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.find('.status-banner-label').text()).toBe('Phase 2 Status');
      expect(wrapper.find('.status-badge').text()).toBe('Submitted');
    });
  });

  it('should render loaded phase 2 submission details', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Review Phase 2');
      expect(wrapper.text()).toContain('Chan Tai Man');
      expect(wrapper.text()).toContain('Future Tech');
      expect(wrapper.text()).toContain('Phase 2 Status');
    });
  });

  it('should render phase 2 download link via API URL helper', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });
    const expectedHref = createApiUrl('/api/submission/phase2-123/download/phase2-pdf');

    await vi.waitFor(() => {
      const link = wrapper.find(`a[href="${expectedHref}"]`);
      expect(link.exists()).toBe(true);
      expect(link.text()).toContain('agreement-final.pdf');
    });
  });

  it('should render Approve and Reject decision buttons', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const buttons = wrapper.findAll('.btn-decision');
      expect(buttons.length).toBe(2);
      expect(buttons[0].text()).toContain('Approve');
      expect(buttons[1].text()).toContain('Reject');
    });
  });

  it('should update decision when Approve button is clicked', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.findAll('.btn-decision').length).toBe(2);
    });

    await wrapper.findAll('.btn-decision')[0].trigger('click');
    expect(wrapper.vm.poDecision).toBe('approved');
    expect(wrapper.find('.btn-decision-approve').classes()).toContain('btn-decision-selected');
  });

  it('should update decision when Reject button is clicked', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.findAll('.btn-decision').length).toBe(2);
    });

    await wrapper.findAll('.btn-decision')[1].trigger('click');
    expect(wrapper.vm.poDecision).toBe('rejected');
    expect(wrapper.find('.btn-decision-reject').classes()).toContain('btn-decision-selected');
  });

  it('should require feedback before rejection', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Save Decision');
    });

    const rejectBtn = wrapper.findAll('.btn-decision')[1];
    await rejectBtn.trigger('click');
    await wrapper.find('.btn-save').trigger('click');

    expect(wrapper.text()).toContain('Please provide feedback before rejecting.');
  });

  it('should save approved phase 2 decision', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...mockSubmission }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Save Decision');
    });

    const approveBtn = wrapper.findAll('.btn-decision')[0];
    await approveBtn.trigger('click');
    await wrapper.find('.btn-save').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Decision saved successfully.');
    });

    expect(globalThis.fetch).toHaveBeenCalledWith(
      createApiUrl('/api/submission/phase2-123/phase2-approval'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('should render loading spinner initially', () => {
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(() => {}));

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    expect(wrapper.find('.spinner').exists()).toBe(true);
    expect(wrapper.text()).toContain('Loading submission');
  });

  it('should render export CSV and PDF buttons with SVG icons', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...mockSubmission }),
    });

    const wrapper = mount(POReviewDetailsPhase2, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const exports = wrapper.findAll('.btn-export');
      expect(exports.length).toBe(2);
      expect(exports[0].text()).toContain('Export CSV');
      expect(exports[1].text()).toContain('Export PDF');
      expect(exports[0].find('svg').exists()).toBe(true);
    });
  });
});
