/**
 * StudentPhase2Contract Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import StudentPhase2Contract from '@/views/StudentPhase2Contract.vue';

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/student-phase2-contract', component: StudentPhase2Contract },
      { path: '/student-dashboard', component: { template: '<div>Dashboard</div>' } },
    ],
  });
}

describe('StudentPhase2Contract Component', () => {
  let wrapper;
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn();

    router = createTestRouter();
    await router.push('/student-phase2-contract');
    await router.isReady();

    wrapper = mount(StudentPhase2Contract, {
      global: { plugins: [router] },
    });
  });

  // ─── Rendering ──────────────────────────────────────────────────────────

  it('should render the HKBU logo in navigation', () => {
    const logo = wrapper.find('.nav-logo');
    expect(logo.exists()).toBe(true);
    expect(logo.attributes('src')).toBe('/hkbu-logo.png');
  });

  it('should render the nav title', () => {
    expect(wrapper.find('.nav-title').text()).toBe('Health & Social Well-Being Internship');
  });

  it('should render the page title', () => {
    expect(wrapper.text()).toContain('Phase 2: Contract Submission');
  });

  it('should render instructions', () => {
    expect(wrapper.text()).toContain('Instructions');
    expect(wrapper.text()).toContain('Download the Phase 2 Agreement Form');
    expect(wrapper.text()).toContain('Upload the PDF file');
  });

  it('should render download template button', () => {
    expect(wrapper.text()).toContain('Download Template');
    expect(wrapper.text()).toContain('Phase2_Agreement_Template.docx');
  });

  it('should render upload zone', () => {
    expect(wrapper.text()).toContain('Drag & drop your signed PDF here');
    expect(wrapper.text()).toContain('Only PDF files accepted');
  });

  it('should render Browse Files button', () => {
    expect(wrapper.text()).toContain('Browse Files');
  });

  it('should render Submit Contract button', () => {
    expect(wrapper.text()).toContain('Submit Contract');
  });

  it('should have submit button disabled when no file uploaded', () => {
    const submitBtn = wrapper.find('.btn-submit');
    expect(submitBtn.attributes('disabled')).toBeDefined();
  });

  // ─── File Upload ────────────────────────────────────────────────────────

  it('should accept PDF files', async () => {
    const pdfFile = new File(['pdf content'], 'contract.pdf', { type: 'application/pdf' });
    wrapper.vm.processFile(pdfFile);

    expect(wrapper.vm.uploadedFile).toBeTruthy();
    expect(wrapper.vm.uploadedFile.name).toBe('contract.pdf');
    expect(wrapper.vm.errorMessage).toBe('');
  });

  it('should reject non-PDF files', async () => {
    const docFile = new File(['doc content'], 'contract.docx', { type: 'application/msword' });
    wrapper.vm.processFile(docFile);

    expect(wrapper.vm.uploadedFile).toBeNull();
    expect(wrapper.vm.errorMessage).toContain('Only PDF');
  });

  it('should reject files larger than 10MB', async () => {
    const bigContent = new Uint8Array(11 * 1024 * 1024);
    const bigFile = new File([bigContent], 'large.pdf', { type: 'application/pdf' });
    wrapper.vm.processFile(bigFile);

    expect(wrapper.vm.uploadedFile).toBeNull();
    expect(wrapper.vm.errorMessage).toContain('10MB');
  });

  it('should display file name after upload', async () => {
    const pdfFile = new File(['content'], 'signed_contract.pdf', { type: 'application/pdf' });
    wrapper.vm.processFile(pdfFile);

    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('signed_contract.pdf');
  });

  // ─── Drag and Drop ────────────────────────────────────────────────────────

  it('should handle drag over state', async () => {
    const uploadZone = wrapper.find('.upload-zone');
    await uploadZone.trigger('dragover');
    expect(wrapper.vm.isDragging).toBe(true);
  });

  it('should handle drag leave state', async () => {
    wrapper.vm.isDragging = true;
    const uploadZone = wrapper.find('.upload-zone');
    await uploadZone.trigger('dragleave');
    expect(wrapper.vm.isDragging).toBe(false);
  });

  // ─── Submit Contract ──────────────────────────────────────────────────────

  it('should show error when submitting without file', async () => {
    wrapper.vm.uploadedFile = null;
    await wrapper.vm.submitContract();
    expect(wrapper.vm.errorMessage).toContain('select a file');
  });

  it('should submit contract successfully', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true });
    window.alert = vi.fn();

    const pdfFile = new File(['content'], 'contract.pdf', { type: 'application/pdf' });
    wrapper.vm.uploadedFile = pdfFile;
    wrapper.vm.submissionId = 'sub-1';

    await wrapper.vm.submitContract();

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('successfully'));
  });

  it('should show error on submission failure', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Failed to submit agreement. Please try again.' }) });

    const pdfFile = new File(['content'], 'contract.pdf', { type: 'application/pdf' });
    wrapper.vm.uploadedFile = pdfFile;
    wrapper.vm.submissionId = 'sub-1';

    await wrapper.vm.submitContract();

    expect(wrapper.vm.errorMessage).toContain('Failed to submit');
  });

  it('should show network error when fetch fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const pdfFile = new File(['content'], 'contract.pdf', { type: 'application/pdf' });
    wrapper.vm.uploadedFile = pdfFile;
    wrapper.vm.submissionId = 'sub-1';

    await wrapper.vm.submitContract();

    expect(wrapper.vm.errorMessage).toContain('Network error');
  });

  it('should disable button and show loading during submission', async () => {
    let resolveSubmit;
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(r => { resolveSubmit = r; }));

    const pdfFile = new File(['content'], 'contract.pdf', { type: 'application/pdf' });
    wrapper.vm.uploadedFile = pdfFile;
    wrapper.vm.submissionId = 'sub-1';

    wrapper.vm.submitContract();
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.isSubmitting).toBe(true);

    resolveSubmit({ ok: true });
  });

  // ─── File Input Trigger ───────────────────────────────────────────────────

  it('should handle file select from input', async () => {
    const pdfFile = new File(['content'], 'test.pdf', { type: 'application/pdf' });
    const fileInput = wrapper.find('input[type="file"]');

    Object.defineProperty(fileInput.element, 'files', { value: [pdfFile] });
    await fileInput.trigger('change');

    expect(wrapper.vm.uploadedFile).toBeTruthy();
  });
});
