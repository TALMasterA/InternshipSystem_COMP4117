# Internship System — Frontend

Vue.js 3 SPA built with Vite. In development, all `/api/*` requests are automatically proxied to the local backend on port 5002 — no extra config needed.

## Setup

```bash
cd frontend
npm install
npm run dev
# Runs at http://localhost:5173
```

## Build for Production

```bash
npm run build    # outputs to dist/
npm run preview  # preview the production build locally
```

## Folder Structure

```
frontend/src/
├── App.vue                    # Root component — global CSS design tokens (:root)
├── main.js                    # Application entry point
├── router.js                  # Vue Router — routes + navigation guards (auth/role)
├── styles.css                 # Global base styles
├── views/                     # Full-page route components
│   ├── Login.vue
│   ├── StudentDashboard.vue
│   ├── SubmissionForm.vue
│   ├── ReviewSubmission.vue
│   ├── StudentPhase2Contract.vue
│   ├── PODashboard.vue
│   ├── PODashboardPhase2.vue
│   ├── POReviewDetails.vue
│   ├── POReviewDetailsPhase2.vue
│   └── AdminPanel.vue
├── store/
│   └── auth.js                # Reactive auth singleton (role, isLoggedIn) persisted to sessionStorage
├── services/
│   ├── auth.service.js        # POST /api/login
│   ├── submissions.service.js # Submission CRUD + CSV/PDF downloads
│   └── contracts.service.js   # Legacy contract API wrappers
└── config/
    └── api.js                 # createApiUrl() — dev proxy vs production base URL
```

## Routes

| Path | Component | Role Required |
|------|-----------|---------------|
| `/login` | Login.vue | — |
| `/student-dashboard` | StudentDashboard.vue | student |
| `/submission-form` | SubmissionForm.vue | student |
| `/review-submission` | ReviewSubmission.vue | student |
| `/student-phase2-contract` | StudentPhase2Contract.vue | student |
| `/po-dashboard` | PODashboard.vue | po, admin |
| `/po-dashboard-phase2` | PODashboardPhase2.vue | po, admin |
| `/po-review-details/:id` | POReviewDetails.vue | po, admin |
| `/po-review-details-phase2/:id` | POReviewDetailsPhase2.vue | po, admin |
| `/admin` | AdminPanel.vue | admin |

## Making API Calls

Always use `createApiUrl()` so the correct base URL is used in both dev and production:

```javascript
import { createApiUrl } from "@/config/api.js";

const res = await fetch(createApiUrl("/api/submissions?page=1&limit=20"));
const body = await res.json();
// body = { data: [...], total, page, limit, pages }
```

## Auth Store

```javascript
import { authStore } from "@/store/auth.js";

authStore.role        // 'student' | 'po' | 'admin' | null
authStore.email       // logged-in user email
authStore.name        // logged-in user display name
authStore.isLoggedIn  // boolean
authStore.isStudent   // boolean
authStore.isPO        // boolean (true for both po and admin)
authStore.login(role, email, name)   // call after successful login
authStore.logout()    // clears state and sessionStorage
```

## Uploaded File Access

- PO/Admin review pages use API download endpoints (not direct `/uploads/*` links):
- `/api/submission/:id/download/supporting-file`
- `/api/submission/:id/download/phase2-pdf`
- These endpoints are Azure-backed for current submissions and are device-independent.
- Legacy local-disk references are treated as unsupported and return an explicit API error.

## Admin Deletion of Submissions

- Admin users can delete records directly from both review queues:
- `PODashboard.vue` (Phase 1 application submissions)
- `PODashboardPhase2.vue` (Phase 2 contract submissions)
- The UI action calls `DELETE /api/submission/:id` and refreshes the list after a successful deletion.
- PO users can view/review records but cannot delete them from these dashboards.

## Tech Stack

- Vue.js 3 + Vue Router 4
- Vite — dev server and build tool
- Azure Static Web Apps — production hosting

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Blank page on a route | Check browser console; ensure backend is running on port 5002 |
| API calls return 404 | Backend must be running (`cd backend && node server.js`) |
| Build fails | Delete `node_modules/` and run `npm install` again |
| Login redirects to `/login` unexpectedly | `sessionStorage` cleared — log in again |
