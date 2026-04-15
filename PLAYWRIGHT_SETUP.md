# Playwright E2E Testing - Quick Start Guide

## What Was Added

✅ **Playwright Test Framework** installed in `frontend/package.json`
- Version: `@playwright/test@^1.40.0`

✅ **New Test Scripts** added to `frontend/package.json`:
```json
"test:e2e": "playwright test",
"test:e2e:ui": "playwright test --ui",
"test:e2e:chrome": "playwright test --project=chromium"
```

✅ **Playwright Configuration** (`frontend/playwright.config.js`)
- Configured for local development
- Base URL: `http://localhost:5173` (frontend)
- Browser support: Chromium, Firefox, WebKit
- Screenshot/trace capture on failure
- Auto-starts dev server

✅ **Chrome DevTools MCP** available in `.vscode/mcp.json`
- Lets the VS Code agent drive a live Chrome session for manual end-to-end checks
- Useful for reproducing UI bugs, inspecting console/network issues, and capturing browser evidence outside the Playwright runner

✅ **Test Files** created in `frontend/src/__tests__/e2e/`:
- `flows.spec.js` - Core user journeys (login, submit, review, approve)
- `integration.spec.js` - API integration and error handling
- `README.md` - Complete testing guide and reference

---

## Prerequisites

Before running tests, ensure you have:

1. **Node.js 18+** installed
2. **Backend running** on `http://localhost:5002`
3. **Frontend running** on `http://localhost:5173`
4. **Test accounts** configured (see team spreadsheet; credentials are loaded via env vars)

---

## Getting Started (3 Steps)

### Step 1: Start the Backend
```bash
cd backend
npm install
node server.js
```

Wait for output:
```
[db] Connected to database
[server] Running on http://localhost:5002
```

### Step 2: Start the Frontend
```bash
cd frontend
npm install
npm run dev
```

Wait for output:
```
  VITE v7.3.1  ready in 123 ms

  ➜  Local:   http://localhost:5173/
  ➜  Press q to quit
```

### Step 3: Run Tests

**Option A: Run all tests in Chrome**
```bash
cd frontend
npm run test:e2e:chrome
```

**Option B: Interactive UI mode (recommended for first time)**
```bash
cd frontend
npm run test:e2e:ui
```

This opens a visual test runner where you can:
- Watch tests run step-by-step
- See real browser interactions
- Inspect HTML/CSS
- Pause and resume
- See detailed errors

**Option C: Run all browsers**
```bash
cd frontend
npm run test:e2e
```

Runs tests in: Chromium, Firefox, WebKit

**Option D: Ask the agent to run a browser-driven check via Chrome MCP**
- Use this when you want the agent to walk the UI, inspect the console/network, or capture screenshots during a manual end-to-end flow.
- The workspace MCP config now includes `chrome-devtools-mcp`, so the agent can use Chrome DevTools tools directly against the local app.
- Keep using Playwright for repeatable scripted regression coverage.

---

## Test Coverage

### What Gets Tested

✅ **Student flows**
- Login / Logout
- Submit Phase 1 application
- Upload Phase 2 contract
- View submission status

✅ **PO flows**
- Login as PO
- View pending submissions dashboard
- Review submission details
- Approve/Reject submissions
- Download attached documents

✅ **Admin flows**
- Login as admin
- View system statistics
- Access admin panel features

✅ **Error handling**
- Invalid login credentials
- Missing required fields
- Network errors
- Access control violations

✅ **Integration**
- Data consistency between API and UI
- File upload verification
- Session management

---

## Test Users

Test credentials are **not** stored in the repository.  
They are loaded at runtime from environment variables (with fallbacks inside the test files for convenience during local development).

| Env Variable | Purpose |
|-------------|---------|
| `TEST_STUDENT_EMAIL` / `TEST_STUDENT_PASSWORD` | Student role |
| `TEST_PO_EMAIL` / `TEST_PO_PASSWORD` | Programme Officer role |
| `TEST_ADMIN_EMAIL` / `TEST_ADMIN_PASSWORD` | Admin role |
| `TEST_STUDENT2_EMAIL` / `TEST_STUDENT2_PASSWORD` | Secondary student (multi-account tests) |

Refer to the **team-shared spreadsheet** for the actual email/password pairs.

---

## Common Commands

```bash
# Run all tests
npm run test:e2e

# Run tests in Chrome only
npm run test:e2e:chrome

# Interactive UI mode
npm run test:e2e:ui

# Debug mode (step through with inspector)
npx playwright test --debug

# Run specific test file
npx playwright test src/__tests__/e2e/flows.spec.js

# Run tests matching pattern
npx playwright test -g "should login"

# View HTML test report
npx playwright show-report
```

---

## Understanding the Tests

### File: `flows.spec.js`
Core user journeys organized in test groups:

1. **Student Phase 1 Application Flow**
   - `should login as student`
   - `should navigate to submission form`
   - `should fill and submit Phase 1 form`

2. **Student Phase 2 Contract Upload**
   - `should upload Phase 2 contract`

3. **PO/Admin Review Flow**
   - `should login as PO and view submissions`
   - `should review Phase 1 submission`
   - `should approve a submission`
   - `should download attached files`

4. **Admin Panel Functions**
   - `should login as admin`
   - `should view admin statistics`

5. **Logout Flow**
   - `should logout successfully`

### File: `integration.spec.js`
Advanced scenarios:

1. **API + UI Integration Tests**
   - Verify data created via API appears in UI
   - Test file upload backend persistence
   - Verify submission list counts

2. **Error Handling**
   - Invalid login attempts
   - Form validation
   - Network failures
   - Access denied scenarios

3. **Navigation and Access Control**
   - Unauthorized user redirection
   - Role-based access enforcement
   - Personal data isolation

---

## Customizing Tests

### Update Test Users
Set environment variables before running tests:
```bash
set TEST_STUDENT_EMAIL=your-email@test.com
set TEST_STUDENT_PASSWORD=your-password
npm run test:e2e:chrome
```

### Update Selectors
If your UI has different HTML:
```javascript
// Change from:
await page.fill('input[type="email"]', email);

// To:
await page.fill('input#emailField', email);
```

### Extend Tests
Add new test files in `src/__tests__/e2e/`:
```javascript
import { test, expect } from '@playwright/test';

test('my new test', async ({ page }) => {
  await page.goto('/');
  // ... your steps
  await expect(page.locator('text=Success')).toBeVisible();
});
```

---

## Troubleshooting

### "Cannot find module @playwright/test"
```bash
cd frontend
npm install
```

### "Port 5173 already in use"
Kill the process using that port, or change the port in `vite.config.js`

### "Page did not navigate after click"
Add explicit wait:
```javascript
await page.click('button');
await page.waitForURL('/new-page');
```

### "Element not found" errors
Use UI mode to inspect:
```bash
npm run test:e2e:ui
```

### Slow tests
- Check if backend/frontend are responsive
- Increase timeout: `{ timeout: 10000 }`
- Run fewer tests in parallel

### Tests pass locally but fail in CI
- Ensure `.env` variables are set in CI
- Check that services (DB) are available
- Verify test data exists (seeded users)

---

## Next Steps

1. **Run your first test**: `npm run test:e2e:ui`
2. **Inspect the flows**: Watch tests run interactively
3. **Customize selectors**: Update to match your actual HTML
4. **Add more scenarios**: Create new `.spec.js` files
5. **Integrate with CI/CD**: Run tests in GitHub Actions

---

## Documentation

For detailed testing guide, see: `frontend/src/__tests__/e2e/README.md`

For Playwright docs: https://playwright.dev
