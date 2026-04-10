/**
 * Login Component Tests
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory } from 'vue-router';
import Login from '@/views/Login.vue';

// Mock the auth service
vi.mock('@/services/auth.service.js', () => ({
  login: vi.fn(),
}));

// Mock the auth store
vi.mock('@/store/auth.js', () => ({
  authStore: {
    role: null,
    email: null,
    name: null,
    userId: null,
    isLoggedIn: false,
    isPO: false,
    isStudent: false,
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

import { login as mockLogin } from '@/services/auth.service.js';
import { authStore } from '@/store/auth.js';

function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/login', component: Login },
      { path: '/student-dashboard', component: { template: '<div>Student</div>' } },
      { path: '/po-dashboard', component: { template: '<div>PO</div>' } },
    ],
  });
}

describe('Login Component', () => {
  let wrapper;
  let router;

  beforeEach(async () => {
    vi.clearAllMocks();
    authStore.isPO = false;
    authStore.isStudent = false;

    router = createTestRouter();
    await router.push('/login');
    await router.isReady();

    wrapper = mount(Login, {
      global: {
        plugins: [router],
      },
    });
  });

  it('should render login form', () => {
    expect(wrapper.find('.login-card').exists()).toBe(true);
    expect(wrapper.findAll('input').length).toBe(2);
    expect(wrapper.find('button.login-btn').exists()).toBe(true);
  });

  it('should render the HKBU logo', () => {
    const logo = wrapper.find('.login-logo');
    expect(logo.exists()).toBe(true);
    expect(logo.attributes('src')).toBe('/hkbu-logo-full.webp');
  });

  it('should have email and password inputs', () => {
    const inputs = wrapper.findAll('input');
    expect(inputs[0].attributes('type')).toBe('email');
    expect(inputs[1].attributes('type')).toBe('password');
  });

  it('should display title', () => {
    expect(wrapper.text()).toContain('Internship System');
  });

  it('should show error when fields are empty', async () => {
    await wrapper.find('.login-btn').trigger('click');
    expect(wrapper.text()).toContain('Please enter email and password');
  });

  it('should show error when only email is entered', async () => {
    await wrapper.find('input[type="email"]').setValue('test@test.com');
    await wrapper.find('.login-btn').trigger('click');
    expect(wrapper.text()).toContain('Please enter email and password');
  });

  it('should call login service on valid submission', async () => {
    mockLogin.mockResolvedValue({ success: true, role: 'student', email: 'test@test.com', name: 'Test' });

    await wrapper.find('input[type="email"]').setValue('test@test.com');
    await wrapper.find('input[type="password"]').setValue('password123');
    await wrapper.find('.login-btn').trigger('click');

    expect(mockLogin).toHaveBeenCalledWith('test@test.com', 'password123');
  });

  it('should call authStore.login on success', async () => {
    mockLogin.mockResolvedValue({ success: true, role: 'student', email: 's@t.com', name: 'S', userId: '12345678' });

    await wrapper.find('input[type="email"]').setValue('s@t.com');
    await wrapper.find('input[type="password"]').setValue('p');
    await wrapper.find('.login-btn').trigger('click');

    expect(authStore.login).toHaveBeenCalledWith('student', 's@t.com', 'S', '12345678');
  });

  it('should show error message on login failure', async () => {
    mockLogin.mockRejectedValue(new Error('Invalid credentials'));

    await wrapper.find('input[type="email"]').setValue('bad@test.com');
    await wrapper.find('input[type="password"]').setValue('wrong');
    await wrapper.find('.login-btn').trigger('click');

    // Wait for async
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Invalid credentials');
    });
  });

  it('should disable button during loading', async () => {
    // Create a promise that never resolves immediately
    let resolveLogin;
    mockLogin.mockReturnValue(new Promise((r) => { resolveLogin = r; }));

    await wrapper.find('input[type="email"]').setValue('test@test.com');
    await wrapper.find('input[type="password"]').setValue('pass');
    await wrapper.find('.login-btn').trigger('click');

    expect(wrapper.find('.login-btn').attributes('disabled')).toBeDefined();
    expect(wrapper.find('.login-btn').text()).toContain('Logging in');

    // Resolve to clean up
    resolveLogin({ success: true, role: 'student' });
  });
});
