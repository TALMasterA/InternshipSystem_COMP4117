/**
 * AdminPanel Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import AdminPanel from '@/views/AdminPanel.vue';

vi.mock('@/store/auth.js', () => ({
  authStore: {
    email: 'admin@test.com',
    name: 'Admin User',
    role: 'admin',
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
      { path: '/admin', component: AdminPanel },
      { path: '/po-dashboard', component: { template: '<div>PO</div>' } },
      { path: '/login', component: { template: '<div>Login</div>' } },
    ],
  });
}

const mockStats = {
  total: 10,
  pending: 4,
  approved: 3,
  rejected: 3,
  users: 5,
  years: ['2025-2026', '2024-2025'],
};

describe('AdminPanel Component', () => {
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    router = createTestRouter();
    await router.push('/admin');
    await router.isReady();
  });

  // ─── Rendering ──────────────────────────────────────────────────────────

  it('should render the admin panel title', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    expect(wrapper.find('.page-title').text()).toBe('Admin Panel');
  });

  it('should render HKBU logo in nav bar', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    const logo = wrapper.find('.nav-logo');
    expect(logo.exists()).toBe(true);
    expect(logo.attributes('src')).toBe('/hkbu-logo.png');
  });

  it('should render nav title', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    expect(wrapper.find('.nav-title').text()).toBe('Health & Social Well-Being Internship');
  });

  it('should render tab navigation with SVG icons', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    const tabs = wrapper.findAll('.tab-item');
    expect(tabs.length).toBe(3);
    expect(tabs[0].text()).toContain('Manage Submissions');
    expect(tabs[1].text()).toContain('Manage Users');
    expect(tabs[2].text()).toContain('Import & Email');
    expect(tabs[0].find('svg').exists()).toBe(true);
  });

  // ─── Stats Display ────────────────────────────────────────────────────────

  it('should display users stat card when loaded', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      const statCards = wrapper.findAll('.stat-card');
      expect(statCards.length).toBe(1);
      expect(wrapper.text()).toContain('5');
      expect(wrapper.text()).toContain('Users');
    });
  });

  it('should not display submission stat cards', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).not.toContain('Total Submissions');
      expect(wrapper.find('.stat-card-pending').exists()).toBe(false);
      expect(wrapper.find('.stat-card-approved').exists()).toBe(false);
      expect(wrapper.find('.stat-card-rejected').exists()).toBe(false);
    });
  });

  // ─── Edit Record Section ─────────────────────────────────────────────────

  it('should render edit submission section', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Edit Submission Record');
  });

  it('should load a record by ID', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '123',
          studentName: 'Alice',
          studentId: 'S001',
          organization: 'Corp',
          position: 'Intern',
          status: 'Pending',
        }),
      });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Edit Submission Record');
    });

    // Set the edit ID
    wrapper.vm.editId = 'S001';
    await wrapper.vm.loadEditRecord();

    expect(wrapper.vm.editRecord).not.toBeNull();
    expect(wrapper.vm.editRecord.studentName).toBe('Alice');
  });

  it('should show error when record is not found', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Not found' }),
      });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Edit Submission Record');
    });

    wrapper.vm.editId = 'INVALID';
    await wrapper.vm.loadEditRecord();

    expect(wrapper.vm.editError).toContain('Not found');
  });

  it('should not load when edit ID is empty', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    wrapper.vm.editId = '';
    await wrapper.vm.loadEditRecord();

    expect(wrapper.vm.editRecord).toBeNull();
  });

  // ─── Save Edit ────────────────────────────────────────────────────────────

  it('should save edited record', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          submission: { id: '123', organization: 'Updated Corp', status: 'Approved' },
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Admin Panel');
    });

    wrapper.vm.editRecord = { _id: '123', organization: 'Updated Corp', status: 'Approved' };
    await wrapper.vm.saveEdit();

    expect(wrapper.vm.editSuccess).toContain('updated successfully');
  });

  it('should show error on save failure', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Save failed' }),
      });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Admin Panel');
    });

    wrapper.vm.editRecord = { _id: '123', organization: 'Corp' };
    await wrapper.vm.saveEdit();

    expect(wrapper.vm.editError).toContain('Save failed');
  });

  // ─── Clear Edit ───────────────────────────────────────────────────────────

  it('should clear edit state', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    wrapper.vm.editRecord = { studentName: 'Test' };
    wrapper.vm.editId = 'S001';
    wrapper.vm.editError = 'some error';
    wrapper.vm.editSuccess = 'some success';

    wrapper.vm.clearEdit();

    expect(wrapper.vm.editRecord).toBeNull();
    expect(wrapper.vm.editId).toBe('');
    expect(wrapper.vm.editError).toBe('');
    expect(wrapper.vm.editSuccess).toBe('');
  });

  // ─── Import Section ──────────────────────────────────────────────────────

  it('should render import section in Import & Email tab', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    wrapper.vm.activeTab = 'import';
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('Import Students from Excel');
  });

  it('should not show import/email in submissions tab', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    // Default tab is submissions
    expect(wrapper.vm.activeTab).toBe('submissions');
    expect(wrapper.text()).not.toContain('Import Students from Excel');
    expect(wrapper.text()).not.toContain('Send Bulk Notification');
  });

  it('should handle file selection for import', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    const file = new File(['data'], 'students.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    wrapper.vm.onFileChange({ target: { files: [file] } });

    expect(wrapper.vm.importFile).toBeTruthy();
    expect(wrapper.vm.importFile.name).toBe('students.xlsx');
  });

  it('should import Excel file successfully', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, inserted: 5, skipped: 1, total: 6 }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Import');
    });

    wrapper.vm.importFile = new File(['data'], 'test.xlsx');
    wrapper.vm.importYear = '2025-2026';
    await wrapper.vm.importExcel();

    expect(wrapper.vm.importResult.success).toBe(true);
    expect(wrapper.vm.importResult.inserted).toBe(5);
  });

  it('should handle import failure', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Invalid file format' }),
      });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Import');
    });

    wrapper.vm.importFile = new File(['bad'], 'bad.xlsx');
    await wrapper.vm.importExcel();

    expect(wrapper.vm.importResult.success).toBe(false);
  });

  // ─── Bulk Email Section ───────────────────────────────────────────────────

  it('should render bulk email section in Import & Email tab', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    wrapper.vm.activeTab = 'import';
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('Send Bulk Notification');
  });

  it('should show error when bulk email fields are empty', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    wrapper.vm.bulkEmailTo = '';
    wrapper.vm.bulkEmailSubject = '';
    wrapper.vm.bulkEmailBody = '';
    await wrapper.vm.sendBulkEmail();

    expect(wrapper.vm.bulkEmailError).toContain('fill in all fields');
  });

  it('should send bulk emails', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Admin Panel');
    });

    wrapper.vm.bulkEmailTo = 'a@test.com, b@test.com';
    wrapper.vm.bulkEmailSubject = 'Test Subject';
    wrapper.vm.bulkEmailBody = 'Test Body';
    await wrapper.vm.sendBulkEmail();

    expect(wrapper.vm.bulkEmailResult).toContain('Sent 2/2');
  });

  // ─── User Management Create User ID ──────────────────────────────────────

  it('should render User ID field in create user form', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    wrapper.vm.activeTab = 'users';
    wrapper.vm.showCreateUser = true;
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('User ID (8 digits)');
  });

  it('should include provided userId when creating a user', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          user: {
            id: 'u-1',
            email: 'newid@test.com',
            role: 'admin',
            name: 'New Admin',
            userId: '12345678',
          },
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Admin Panel');
    });

    wrapper.vm.newUser = {
      email: 'newid@test.com',
      password: 'pass123',
      name: 'New Admin',
      role: 'admin',
      userId: '12345678',
    };
    await wrapper.vm.createUser();

    const [, createOpts] = globalThis.fetch.mock.calls[1];
    const body = JSON.parse(createOpts.body);
    expect(body.userId).toBe('12345678');
    expect(wrapper.vm.createUserSuccess).toContain('12345678');
  });

  it('should reject invalid userId before API call', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Admin Panel');
    });

    wrapper.vm.newUser = {
      email: 'badid@test.com',
      password: 'pass123',
      name: 'Bad ID',
      role: 'student',
      userId: '12',
    };
    await wrapper.vm.createUser();

    expect(wrapper.vm.createUserError).toContain('8 digits');
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  // ─── Phase 2 Fields ──────────────────────────────────────────────────────

  it('should display Phase 2 fields when record is loaded', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => mockStats })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: '123',
          studentName: 'Alice',
          studentId: 'S001',
          organization: 'Corp',
          position: 'Intern',
          status: 'Approved',
          phase2Status: 'Submitted',
          phase2UploadedFile: 'contract.pdf',
          phase2Message: 'Looks good',
        }),
      });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Edit Submission Record');
    });

    wrapper.vm.editId = 'S001';
    await wrapper.vm.loadEditRecord();
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('Phase 1');
    expect(wrapper.text()).toContain('Phase 2');
    expect(wrapper.text()).toContain('Phase 2 Status');
    expect(wrapper.text()).toContain('Phase 2 PO Feedback');
  });

  // ─── Navigation Links ────────────────────────────────────────────────────

  it('should show PO Dashboard link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('PO Dashboard');
  });

  it('should show Logout link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockStats,
    });

    const wrapper = mount(AdminPanel, { global: { plugins: [router] } });

    expect(wrapper.text()).toContain('Logout');
  });
});
