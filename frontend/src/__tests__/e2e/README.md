# End-to-End Testing with Playwright

This directory contains end-to-end tests for the Internship System using Playwright.

## Setup

### 1. Install Dependencies

Playwright has already been added to `package.json`. Install it:

```bash
cd frontend
npm install
```

This will install `@playwright/test` and download the necessary browser binaries (Chromium, Firefox, WebKit).

### 2. Ensure Backend is Running

The e2e tests require both the frontend and backend to be running:

```bash
# Terminal 1: Start backend
cd backend
npm install
node server.js
# Expected: [server] Running on http://localhost:5002

# Terminal 2: Start frontend
cd frontend
npm run dev
# Expected: http://localhost:5173
```

**Important**: Make sure you have test accounts in the database. Credentials are loaded from environment variables at runtime (see "Test Data" section below).

## Running Tests

### Run All Tests (All Browsers)
```bash
npm run test:e2e
```

### Run Tests in Chrome Only
```bash
npm run test:e2e:chrome
```

### Run Tests with UI Mode (Interactive)
```bash
npm run test:e2e:ui
```

This opens an interactive browser where you can:
- See tests run step-by-step
- Pause/resume execution
- Inspect elements
- Retry tests

### Run Tests in Debug Mode
```bash
npx playwright test --debug
```

### Run Specific Test File
```bash
npx playwright test src/__tests__/e2e/flows.spec.js
```

### Run Tests Matching a Pattern
```bash
npx playwright test -g "should login"
```

## Test Files

### `flows.spec.js`
Core user journey tests covering:
- **Student Phase 1 Application**: Login, submit form, required fields
- **Student Phase 2 Contract**: Upload signed contract
- **PO/Admin Review**: Login, view submissions, review details, approve, download
- **Admin Panel**: Login, view statistics
- **Logout**: Verify session cleanup

### `integration.spec.js`
Integration and error handling tests covering:
- **API + UI Integration**: Verify data consistency between API and UI
- **Error Handling**: Invalid login, missing fields, network errors
- **Navigation & Access Control**: Unauthorized access, role-based access, session security

## Test Data

Test credentials are **not** hardcoded in the repository. They are loaded at runtime from environment variables with local-only fallbacks inside the spec files.

| Env Variable | Purpose |
|-------------|---------|
| `TEST_STUDENT_EMAIL` / `TEST_STUDENT_PASSWORD` | Student role |
| `TEST_PO_EMAIL` / `TEST_PO_PASSWORD` | Programme Officer role |
| `TEST_ADMIN_EMAIL` / `TEST_ADMIN_PASSWORD` | Admin role |
| `TEST_STUDENT2_EMAIL` / `TEST_STUDENT2_PASSWORD` | Secondary student |

Refer to the **team-shared spreadsheet** for the actual email/password pairs.

You can override them when running tests:

```bash
set TEST_STUDENT_EMAIL=user@example.com
set TEST_STUDENT_PASSWORD=secret
npm run test:e2e:chrome
```

## Configuration

Playwright configuration is in `frontend/playwright.config.js`:

- **baseURL**: `http://localhost:5173` (frontend)
- **testDir**: `src/__tests__/e2e`
- **Browsers**: Chromium, Firefox, WebKit
- **Screenshots**: Captured on failure only
- **Traces**: Recorded on first retry for debugging
- **Reporter**: HTML report (generated in `playwright-report/`)

## Viewing Test Reports

After running tests, open the HTML report:

```bash
npx playwright show-report
```

This opens a visual report with:
- Test status (passed/failed)
- Execution time
- Screenshots on failure
- Detailed error traces
- Video recordings (optional)

## Customizing Tests

### Adding New Tests

1. Create or edit a `.spec.js` file in `src/__tests__/e2e/`
2. Use the test syntax:

```javascript
import { test, expect } from '@playwright/test';

test('should do something', async ({ page }) => {
  await page.goto('/');
  // ... your test steps
  await expect(page.locator('text=Success')).toBeVisible();
});
```

### Updating Selectors

The tests use selectors that match the actual Vue components:

- `input[type="email"]` - Email input
- `input[type="password"]` - Password input
- `button.login-btn` - Login button
- `.error-message` - Login error feedback
- `.page-title` - Page heading
- `.nav-link-logout` - Logout link
- `.stat-card` - Dashboard stat cards
- `.empty-state-card` - Empty submission state
- `button:has-text("text")` - Buttons by text content

### Adding File Upload Tests

For Phase 2 contract uploads, use:

```javascript
const fileInput = page.locator('input[type="file"]');
await fileInput.setInputFiles('./path/to/file.pdf');
await page.click('button:has-text("Upload")');
```

### Testing with Different Screen Sizes

Tests run on desktop by default. To test mobile:

```javascript
test('should work on mobile', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 667 }
  });
  const page = await context.newPage();
  // ... test code
});
```

## Troubleshooting

### Tests can't find the app
- Verify frontend is running: `http://localhost:5173`
- Check backend is running: `http://localhost:5002`
- Check `.env` and credentials are correct

### Tests fail with "element not found"
- Run with UI mode: `npm run test:e2e:ui`
- Inspect the page to verify selectors match your UI
- Update selectors in the test file

### "Timed out waiting for event"
- Increase timeout: `{ timeout: 10000 }`
- Verify the expected element appears on page
- Check for JavaScript errors in the console

### Browser binaries not installed
```bash
npx playwright install chromium
npx playwright install firefox
npx playwright install webkit
```

## CI/CD Integration

To run tests in CI/CD (e.g., GitHub Actions):

1. Install dependencies: `npm ci`
2. Run tests: `npm run test:e2e`
3. Upload report: `actions/upload-artifact@v2` with path `playwright-report/`

Example GitHub Actions workflow:

```yaml
- name: Install dependencies
  run: npm ci
  
- name: Run E2E tests
  run: npm run test:e2e
  
- name: Upload report
  if: always()
  uses: actions/upload-artifact@v2
  with:
    name: playwright-report
    path: playwright-report/
```

## Best Practices

1. **Isolate tests**: Each test should be independent and not rely on previous test state
2. **Use meaningful names**: Test names should describe what they verify
3. **Wait for elements**: Always use `expect()` or `waitForEvent()` before interacting
4. **Handle flakiness**: Use `{ timeout: 5000 }` for slow operations
5. **Test user journeys**: Focus on complete flows rather than individual elements
6. **Avoid hard waits**: Use `waitForURL()`, `waitForEvent()`, or element visibility

## Additional Resources

- [Playwright Documentation](https://playwright.dev)
- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Selectors Guide](https://playwright.dev/docs/selectors)
- [API Reference](https://playwright.dev/docs/api/class-page)
