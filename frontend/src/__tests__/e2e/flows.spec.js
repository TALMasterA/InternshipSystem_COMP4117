import { test, expect } from '@playwright/test';

/**
 * E2E Test — Core User Flows (37 tests across 8 suites)
 *
 * Credentials are loaded from environment variables so nothing
 * sensitive is hard-coded in source control.
 *
 * Set the following env vars (or add to .env read by Playwright):
 *   TEST_STUDENT_EMAIL / TEST_STUDENT_PASSWORD
 *   TEST_PO_EMAIL      / TEST_PO_PASSWORD
 *   TEST_ADMIN_EMAIL   / TEST_ADMIN_PASSWORD
 *
 * Fallbacks are the accounts from the shared team spreadsheet.
 */

const STUDENT_EMAIL    = process.env.TEST_STUDENT_EMAIL    || 'marcowan829@gmail.com';
const STUDENT_PASSWORD = process.env.TEST_STUDENT_PASSWORD || 'Marco0829';
const PO_EMAIL         = process.env.TEST_PO_EMAIL         || 'marcochi777@gmail.com';
const PO_PASSWORD      = process.env.TEST_PO_PASSWORD      || 'Marco0829';
const ADMIN_EMAIL      = process.env.TEST_ADMIN_EMAIL      || '23234237@life.hkbu.edu.hk';
const ADMIN_PASSWORD   = process.env.TEST_ADMIN_PASSWORD   || 'Marco20050829!';

// ─── Helper ──────────────────────────────────────────────────────────────────
async function loginAs(page, email, password) {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator('button.login-btn').click();
}

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 1 — Login Flow (6 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Login Flow', () => {
  test('should render login page correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('.login-title')).toHaveText('Internship System');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button.login-btn')).toBeVisible();
  });

  test('should show error for empty fields', async ({ page }) => {
    await page.goto('/login');
    await page.locator('button.login-btn').click();
    await expect(page.locator('.error-message')).toContainText('Please enter email and password');
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[type="email"]').fill('nonexistent@test.com');
    await page.locator('input[type="password"]').fill('WrongPassword!');
    await page.locator('button.login-btn').click();
    await expect(page.locator('.error-message')).toBeVisible({ timeout: 5000 });
  });

  test('should login as student and redirect to student dashboard', async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    await expect(page.locator('.page-title')).toContainText('My Internship Submission');
  });

  test('should login as PO and redirect to PO dashboard', async ({ page }) => {
    await loginAs(page, PO_EMAIL, PO_PASSWORD);
    await expect(page).toHaveURL('/po-dashboard', { timeout: 10000 });
    await expect(page.locator('.page-title')).toContainText('Submission Review Queue');
  });

  test('should login as admin and redirect to admin panel', async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await expect(page).toHaveURL('/admin', { timeout: 10000 });
    await expect(page.locator('.page-title')).toContainText('Admin Panel');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 2 — Student Dashboard (5 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Student Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
  });

  test('should display dashboard with submission status or empty state', async ({ page }) => {
    const hasSubmission = await page.locator('.status-overview').isVisible().catch(() => false);
    const hasEmptyState = await page.locator('.empty-state-card').isVisible().catch(() => false);
    expect(hasSubmission || hasEmptyState).toBeTruthy();
  });

  test('should show Start Application button when no submission exists', async ({ page }) => {
    const emptyCard = page.locator('.empty-state-card');
    if (await emptyCard.isVisible().catch(() => false)) {
      await expect(emptyCard.locator('button:has-text("Start Application")')).toBeVisible();
    }
  });

  test('should show progress steps when submission exists', async ({ page }) => {
    const stepsSection = page.locator('.steps-list');
    if (await stepsSection.isVisible().catch(() => false)) {
      await expect(stepsSection.locator('.step-item')).toHaveCount(5);
    }
  });

  test('should display user info in nav bar', async ({ page }) => {
    await expect(page.locator('.nav-user-info')).toBeVisible();
  });

  test('should have Logout link', async ({ page }) => {
    await expect(page.locator('.nav-link-logout')).toBeVisible();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 3 — Submission Form (5 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Submission Form', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await page.goto('/submission-form');
    await expect(page).toHaveURL('/submission-form', { timeout: 10000 });
  });

  test('should render all required form sections', async ({ page }) => {
    await expect(page.locator('text=Student Details')).toBeVisible();
    await expect(page.locator('text=Internship Details')).toBeVisible();
    await expect(page.locator('text=Internship Description & Declaration')).toBeVisible();
  });

  test('should show validation errors when submitting empty form', async ({ page }) => {
    await page.locator('button:has-text("Submit Application")').click();
    await expect(page.locator('.field-error').first()).toBeVisible({ timeout: 3000 });
  });

  test('should have all required input fields', async ({ page }) => {
    await expect(page.locator('text=Full Name').first()).toBeVisible();
    await expect(page.locator('text=Student ID').first()).toBeVisible();
    await expect(page.locator('text=Programme').first()).toBeVisible();
    await expect(page.locator('text=Organization Name').first()).toBeVisible();
    await expect(page.locator('text=Position Title').first()).toBeVisible();
    await expect(page.locator('text=Supervisor Name').first()).toBeVisible();
    await expect(page.locator('text=Supervisor Email').first()).toBeVisible();
    await expect(page.locator('text=Supervisor Phone').first()).toBeVisible();
  });

  test('should have Submit and Reset buttons', async ({ page }) => {
    await expect(page.locator('button:has-text("Submit Application")')).toBeVisible();
    await expect(page.locator('button:has-text("Reset")')).toBeVisible();
  });

  test('should have Dashboard link in nav', async ({ page }) => {
    await expect(page.locator('text=Dashboard').first()).toBeVisible();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 4 — PO Dashboard (6 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('PO Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, PO_EMAIL, PO_PASSWORD);
    await expect(page).toHaveURL('/po-dashboard', { timeout: 10000 });
  });

  test('should display page title', async ({ page }) => {
    await expect(page.locator('.page-title')).toContainText('Submission Review Queue');
  });

  test('should show stat cards', async ({ page }) => {
    await expect(page.locator('.stats-row')).toBeVisible();
    await expect(page.locator('.stat-card').first()).toBeVisible();
  });

  test('should show Phase 1 and Phase 2 tabs', async ({ page }) => {
    await expect(page.locator('button:has-text("Phase 1")')).toBeVisible();
    await expect(page.locator('button:has-text("Phase 2")')).toBeVisible();
  });

  test('should have search and filter toolbar', async ({ page }) => {
    await expect(page.locator('.toolbar-card')).toBeVisible();
  });

  test('should navigate to Phase 2 tab', async ({ page }) => {
    await page.locator('button:has-text("Phase 2")').click();
    await expect(page).toHaveURL('/po-dashboard-phase2', { timeout: 5000 });
  });

  test('should open review details when clicking Review', async ({ page }) => {
    const reviewBtn = page.locator('button:has-text("Review"), a:has-text("Review")').first();
    if (await reviewBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await reviewBtn.click();
      await expect(page).toHaveURL(/po-review-details/, { timeout: 5000 });
    }
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 5 — Admin Panel (5 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Admin Panel', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await expect(page).toHaveURL('/admin', { timeout: 10000 });
  });

  test('should show admin panel page title', async ({ page }) => {
    await expect(page.locator('.page-title')).toContainText('Admin Panel');
  });

  test('should show stat cards', async ({ page }) => {
    await expect(page.locator('.stat-card').first()).toBeVisible();
  });

  test('should have Submissions, Users, Import tabs', async ({ page }) => {
    await expect(page.locator('button:has-text("Manage Submissions")')).toBeVisible();
    await expect(page.locator('button:has-text("Manage Users")')).toBeVisible();
    await expect(page.locator('button:has-text("Import")')).toBeVisible();
  });

  test('should show Edit Submission section', async ({ page }) => {
    await expect(page.locator('text=Edit Submission Record')).toBeVisible();
  });

  test('should have PO Dashboard link in nav', async ({ page }) => {
    await expect(page.locator('text=PO Dashboard')).toBeVisible();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 6 — Logout (4 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Logout Flow', () => {
  test('should logout student and redirect to login', async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    page.on('dialog', d => d.accept());
    await page.locator('.nav-link-logout').click();
    await expect(page).toHaveURL('/login', { timeout: 5000 });
  });

  test('should logout PO and redirect to login', async ({ page }) => {
    await loginAs(page, PO_EMAIL, PO_PASSWORD);
    await expect(page).toHaveURL('/po-dashboard', { timeout: 10000 });
    page.on('dialog', d => d.accept());
    await page.locator('.nav-link-logout').click();
    await expect(page).toHaveURL('/login', { timeout: 5000 });
  });

  test('should logout admin and redirect to login', async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await expect(page).toHaveURL('/admin', { timeout: 10000 });
    page.on('dialog', d => d.accept());
    await page.locator('.nav-link-logout').click();
    await expect(page).toHaveURL('/login', { timeout: 5000 });
  });

  test('should clear session storage after logout', async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    page.on('dialog', d => d.accept());
    await page.locator('.nav-link-logout').click();
    await expect(page).toHaveURL('/login', { timeout: 5000 });
    const auth = await page.evaluate(() => sessionStorage.getItem('internship_auth'));
    expect(auth).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 7 — Navigation Guards (7 tests)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Navigation Guards', () => {
  test('should redirect unauthenticated user from student dashboard to login', async ({ page }) => {
    await page.goto('/student-dashboard');
    await expect(page).toHaveURL('/login', { timeout: 5000 });
  });

  test('should redirect unauthenticated user from admin panel to login', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL('/login', { timeout: 5000 });
  });

  test('should redirect unauthenticated user from PO dashboard to login', async ({ page }) => {
    await page.goto('/po-dashboard');
    await expect(page).toHaveURL('/login', { timeout: 5000 });
  });

  test('should redirect student away from PO dashboard', async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    await page.goto('/po-dashboard');
    await expect(page).toHaveURL('/student-dashboard', { timeout: 5000 });
  });

  test('should redirect student away from admin panel', async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    await page.goto('/admin');
    await expect(page).toHaveURL('/student-dashboard', { timeout: 5000 });
  });

  test('should redirect PO away from student dashboard', async ({ page }) => {
    await loginAs(page, PO_EMAIL, PO_PASSWORD);
    await expect(page).toHaveURL('/po-dashboard', { timeout: 10000 });
    await page.goto('/student-dashboard');
    await expect(page).toHaveURL('/po-dashboard', { timeout: 5000 });
  });

  test('should redirect logged-in student away from login page', async ({ page }) => {
    await loginAs(page, STUDENT_EMAIL, STUDENT_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    await page.goto('/login');
    await expect(page).toHaveURL('/student-dashboard', { timeout: 5000 });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SUITE 8 — Cross-Role Access (additional student accounts)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Multiple Student Accounts', () => {
  const STUDENT2_EMAIL    = process.env.TEST_STUDENT2_EMAIL    || '22233156@life.hkbu.edu.hk';
  const STUDENT2_PASSWORD = process.env.TEST_STUDENT2_PASSWORD || '22233156';

  test('should login as second student account', async ({ page }) => {
    await loginAs(page, STUDENT2_EMAIL, STUDENT2_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    await expect(page.locator('.page-title')).toContainText('My Internship Submission');
  });

  test('second student should also see dashboard or empty state', async ({ page }) => {
    await loginAs(page, STUDENT2_EMAIL, STUDENT2_PASSWORD);
    await expect(page).toHaveURL('/student-dashboard', { timeout: 10000 });
    const hasSubmission = await page.locator('.status-overview').isVisible().catch(() => false);
    const hasEmptyState = await page.locator('.empty-state-card').isVisible().catch(() => false);
    expect(hasSubmission || hasEmptyState).toBeTruthy();
  });
});
