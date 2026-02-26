/**
 * SubmissionForm Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import SubmissionForm from '@/views/SubmissionForm.vue';

vi.mock('@/store/auth.js', () => ({
  authStore: {
    email: 'student@test.com',
    name: 'Test Student',
    role: 'student',
    isLoggedIn: true,
  },
}));

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/submission-form', component: SubmissionForm },
      { path: '/student-dashboard', component: { template: '<div>Dashboard</div>' } },
    ],
  });
}

describe('SubmissionForm Component', () => {
  let wrapper;
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    globalThis.fetch = vi.fn();

    router = createTestRouter();
    await router.push('/submission-form');
    await router.isReady();

    wrapper = mount(SubmissionForm, {
      global: { plugins: [router] },
    });
  });

  // ─── Rendering ──────────────────────────────────────────────────────────────

  it('should render the form title', () => {
    expect(wrapper.text()).toContain('Internship Information Submission');
  });

  it('should render Student Details section', () => {
    expect(wrapper.text()).toContain('Student Details');
    expect(wrapper.text()).toContain('Full Name');
    expect(wrapper.text()).toContain('Student ID');
    expect(wrapper.text()).toContain('Programme');
  });

  it('should render Internship Details section', () => {
    expect(wrapper.text()).toContain('Internship Details');
    expect(wrapper.text()).toContain('Organization Name');
    expect(wrapper.text()).toContain('Position Title');
    expect(wrapper.text()).toContain('Duration');
    expect(wrapper.text()).toContain('Hours per Week');
  });

  it('should render Supervisor fields', () => {
    expect(wrapper.text()).toContain('Supervisor Name');
    expect(wrapper.text()).toContain('Supervisor Email');
    expect(wrapper.text()).toContain('Supervisor Phone');
  });

  it('should render Declaration checkboxes', () => {
    expect(wrapper.text()).toContain('I confirm that I have not yet started');
    expect(wrapper.text()).toContain('failure to comply');
  });

  it('should render Submit and Reset buttons', () => {
    expect(wrapper.find('.btn-submit').exists()).toBe(true);
    expect(wrapper.find('.btn-reset').exists()).toBe(true);
  });

  it('should render programme select with options', () => {
    const select = wrapper.find('select');
    expect(select.exists()).toBe(true);
    const options = select.findAll('option');
    expect(options.length).toBeGreaterThanOrEqual(4); // placeholder + 3 programmes
  });

  // ─── Validation ─────────────────────────────────────────────────────────────

  it('should show validation errors when submitting empty form', async () => {
    await wrapper.find('.btn-submit').trigger('click');
    expect(wrapper.text()).toContain('Please fix the errors');
  });

  it('should show error for missing full name on blur', async () => {
    const inputs = wrapper.findAll('input[type="text"]');
    const fullNameInput = inputs[0];
    await fullNameInput.setValue('');
    await fullNameInput.trigger('blur');
    expect(wrapper.text()).toContain('Full name is required');
  });

  it('should show error for missing student ID on blur', async () => {
    const inputs = wrapper.findAll('input[type="text"]');
    const studentIdInput = inputs[1];
    await studentIdInput.setValue('');
    await studentIdInput.trigger('blur');
    expect(wrapper.text()).toContain('Student ID is required');
  });

  it('should show error for missing programme on submit', async () => {
    await wrapper.find('.btn-submit').trigger('click');
    expect(wrapper.text()).toContain('Please select a programme');
  });

  it('should show error for missing organization on submit', async () => {
    await wrapper.find('.btn-submit').trigger('click');
    expect(wrapper.text()).toContain('Organization name is required');
  });

  it('should show error for invalid supervisor email', async () => {
    const emailInput = wrapper.find('input[type="email"]');
    await emailInput.setValue('invalid-email');
    await emailInput.trigger('blur');
    expect(wrapper.text()).toContain('valid email');
  });

  it('should show error for invalid supervisor phone', async () => {
    const phoneInput = wrapper.find('input[type="tel"]');
    await phoneInput.setValue('abc');
    await phoneInput.trigger('blur');
    expect(wrapper.text()).toContain('valid phone');
  });

  it('should show error for invalid hours per week', async () => {
    const numberInput = wrapper.find('input[type="number"]');
    await numberInput.setValue('100');
    await numberInput.trigger('blur');
    expect(wrapper.text()).toContain('between 1 and 80');
  });

  it('should show error when checkboxes are not ticked', async () => {
    await wrapper.find('.btn-submit').trigger('click');
    expect(wrapper.text()).toContain('confirm you have not started');
    expect(wrapper.text()).toContain('confirm compliance');
  });

  // ─── Form Reset ─────────────────────────────────────────────────────────────

  it('should reset form when Reset button is clicked', async () => {
    const inputs = wrapper.findAll('input[type="text"]');
    await inputs[0].setValue('John Doe');
    await inputs[1].setValue('S12345');

    await wrapper.find('.btn-reset').trigger('click');

    expect(inputs[0].element.value).toBe('');
    expect(inputs[1].element.value).toBe('');
  });

  // ─── Character Count ───────────────────────────────────────────────────────

  it('should update character count for description', async () => {
    const textarea = wrapper.find('textarea');
    await textarea.setValue('Hello world');
    await textarea.trigger('input');
    expect(wrapper.text()).toContain('11 / 300');
  });

  it('should truncate description to 300 characters', async () => {
    const textarea = wrapper.find('textarea');
    const longText = 'A'.repeat(350);
    await textarea.setValue(longText);
    await textarea.trigger('input');
    expect(wrapper.vm.formData.description.length).toBeLessThanOrEqual(300);
  });

  // ─── Successful Submission ──────────────────────────────────────────────────

  it('should submit form successfully with valid data', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, submissionId: 'abc123' }),
    });

    // Fill all required fields
    const textInputs = wrapper.findAll('input[type="text"]');
    await textInputs[0].setValue('John Doe');        // fullName
    await textInputs[1].setValue('S12345');           // studentId
    await textInputs[2].setValue('Tech Corp');        // organizationName
    await textInputs[3].setValue('Software Intern');  // positionTitle
    await textInputs[4].setValue('01/06/2025 - 31/08/2025');  // duration
    await textInputs[5].setValue('Dr. Supervisor');   // supervisorName

    // Select programme
    await wrapper.find('select').setValue('bsc-computing');

    // Hours per week
    await wrapper.find('input[type="number"]').setValue('40');

    // Supervisor email & phone
    await wrapper.find('input[type="email"]').setValue('supervisor@corp.com');
    await wrapper.find('input[type="tel"]').setValue('12345678');

    // Description
    await wrapper.find('textarea').setValue('Test internship description');

    // Check declaration checkboxes
    const checkboxes = wrapper.findAll('input[type="checkbox"]');
    await checkboxes[0].setValue(true);
    await checkboxes[1].setValue(true);

    await wrapper.find('.btn-submit').trigger('click');

    // Wait for async submission
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Application Submitted');
    });
  });

  it('should show error on submission failure', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Server error' }),
    });

    // Fill all required fields
    const textInputs = wrapper.findAll('input[type="text"]');
    await textInputs[0].setValue('John Doe');
    await textInputs[1].setValue('S12345');
    await textInputs[2].setValue('Tech Corp');
    await textInputs[3].setValue('Software Intern');
    await textInputs[4].setValue('01/06/2025 - 31/08/2025');
    await textInputs[5].setValue('Dr. Supervisor');
    await wrapper.find('select').setValue('bsc-computing');
    await wrapper.find('input[type="number"]').setValue('40');
    await wrapper.find('input[type="email"]').setValue('sup@corp.com');
    await wrapper.find('input[type="tel"]').setValue('12345678');
    await wrapper.find('textarea').setValue('Test description');
    const checkboxes = wrapper.findAll('input[type="checkbox"]');
    await checkboxes[0].setValue(true);
    await checkboxes[1].setValue(true);

    await wrapper.find('.btn-submit').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Server error');
    });
  });

  it('should show network error on fetch failure', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    const textInputs = wrapper.findAll('input[type="text"]');
    await textInputs[0].setValue('John Doe');
    await textInputs[1].setValue('S12345');
    await textInputs[2].setValue('Tech Corp');
    await textInputs[3].setValue('Software Intern');
    await textInputs[4].setValue('01/06/2025 - 31/08/2025');
    await textInputs[5].setValue('Dr. Supervisor');
    await wrapper.find('select').setValue('bsc-computing');
    await wrapper.find('input[type="number"]').setValue('40');
    await wrapper.find('input[type="email"]').setValue('sup@corp.com');
    await wrapper.find('input[type="tel"]').setValue('12345678');
    await wrapper.find('textarea').setValue('Test description');
    const checkboxes = wrapper.findAll('input[type="checkbox"]');
    await checkboxes[0].setValue(true);
    await checkboxes[1].setValue(true);

    await wrapper.find('.btn-submit').trigger('click');

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Network error');
    });
  });

  it('should disable submit button while submitting', async () => {
    let resolveSubmit;
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(r => { resolveSubmit = r; }));

    const textInputs = wrapper.findAll('input[type="text"]');
    await textInputs[0].setValue('John Doe');
    await textInputs[1].setValue('S12345');
    await textInputs[2].setValue('Tech Corp');
    await textInputs[3].setValue('Software Intern');
    await textInputs[4].setValue('01/06/2025 - 31/08/2025');
    await textInputs[5].setValue('Dr. Supervisor');
    await wrapper.find('select').setValue('bsc-computing');
    await wrapper.find('input[type="number"]').setValue('40');
    await wrapper.find('input[type="email"]').setValue('sup@corp.com');
    await wrapper.find('input[type="tel"]').setValue('12345678');
    await wrapper.find('textarea').setValue('Test description');
    const checkboxes = wrapper.findAll('input[type="checkbox"]');
    await checkboxes[0].setValue(true);
    await checkboxes[1].setValue(true);

    await wrapper.find('.btn-submit').trigger('click');

    expect(wrapper.find('.btn-submit').attributes('disabled')).toBeDefined();
    expect(wrapper.find('.btn-submit').text()).toContain('Submitting');

    resolveSubmit({ ok: true, json: async () => ({ success: true }) });
  });

  // ─── File Upload ────────────────────────────────────────────────────────────

  it('should display uploaded file name', async () => {
    const file = new File(['content'], 'document.pdf', { type: 'application/pdf' });
    const fileInput = wrapper.find('input[type="file"]');

    Object.defineProperty(fileInput.element, 'files', { value: [file] });
    await fileInput.trigger('change');

    expect(wrapper.text()).toContain('document.pdf');
  });
});
