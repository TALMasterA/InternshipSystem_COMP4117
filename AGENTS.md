# AGENTS.md

Rules for any AI coding agent (Claude, Copilot, Codex, Grok and others) working in this repository. `CLAUDE.md` and `.github/copilot-instructions.md` point here, so the rules live in one place.

Read this file, then `README.md` (what the app is, setup, "Current status"). For deeper detail: `backend/README.md`, `frontend/README.md`, `DEPLOYMENT.md`, `DESIGN_SPECIFICATION.md`.

## What this is

A web app for the HSWB3005 summer-internship approval process at HKBU, built as a COMP4117 group project (Feb to Apr 2026). Students submit a Phase 1 form and a Phase 2 signed agreement; Programme Office (PO) and admin users review, approve or reject, and export. **The project is finished and archived.** Treat any new work as maintenance unless the owner says otherwise.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue.js 3 (Options API), Vue Router 4, Vite 7, plain CSS (tokens in `App.vue`) |
| Backend | Node.js, Express 4, Mongoose 9 |
| Database | Azure Cosmos DB (MongoDB API), database name `Phase1FormDB` |
| Files | Azure Blob Storage (`@azure/storage-blob`), Multer for the upload step |
| Exports | PDFKit (PDF), archiver/JSZip (ZIP), xlsx (Excel import), CSV |
| Email | Azure Communication Services, SMTP (nodemailer) as fallback — `backend/utils/email.js` |
| Tests | Backend: Jest + Supertest + mongodb-memory-server. Frontend: Vitest + Vue Test Utils (happy-dom/jsdom). E2E: Playwright |
| Deploy | Frontend: Azure Static Web Apps. Backend: Azure Web Apps. Both via GitHub Actions on push to `main` |

JavaScript only. No TypeScript, no linter or formatter is set up.

## Folder layout

```
backend/
  server.js            Entry point: CORS, routes, health check, template download, SPA fallback
  config/database.js   Mongoose connection
  models/              User, Submission, Contract
  routes/              auth, submissions, contracts, exports, admin, uploads (all mounted at /api)
  middleware/upload.js Multer config
  utils/               azure-blob.js, email.js
  __tests__/           Jest tests (routes/, models/, utils/)
  *.js scripts         One-off maintenance: migrate-phase1, backfill-userids, reset-password, check-passwords, test-email
frontend/src/
  views/               One Vue file per route (student, PO, admin pages)
  services/            API calls (auth, submissions, contracts)
  store/auth.js        Session state in sessionStorage
  config/api.js        createApiUrl() — base URL for every API call
  router.js            Routes + role guards
  utils/programme.js
  __tests__/           Vitest tests; e2e/ holds Playwright specs
prototypes/            Static HTML mock-ups (not served)
docs/reference/        Required form content
docs/reports/          Team-Todo-List.md (known bugs), e2e evidence
.github/workflows/     Azure deploy workflows
.github/skills/        Agent skills for backend/frontend changes and release checks
```

The `.docx`/`.pdf` templates at the repo root are used at run time (see Decisions). `backend_log.txt` and `Comp4117 Assessments.pdf` are course leftovers.

## Code style

Match the file you are in:

- Backend: CommonJS (`require`), `async`/`await` route handlers, a banner comment `// ─── Section ───` between route groups, JSON error responses `{ error: '...' }`.
- Frontend: Vue single-file components with the Options API (`data`, `methods`, `mounted`), scoped CSS, design tokens from `App.vue`.
- Every API call and download link goes through `createApiUrl()`. Never hard-code a backend host.
- Comments explain why. Keep file header comments current when a file's job changes.

## Branch and PR rules

- Never push to `main`. A push to `main` deploys the frontend and (for `backend/**` changes) the backend to Azure.
- Work on a new branch and open a pull request into `main`. Never merge without the owner's (TALMasterA) explicit OK.
- Docs change in the same PR as the code they describe: `README.md`, `backend/README.md`, `frontend/README.md`, `DEPLOYMENT.md`, `DESIGN_SPECIFICATION.md`, and the "Current status" section of `README.md`.
- Record new decisions in the "Decisions" list below.

## Checks to run before finishing

```bash
cd backend  && npm ci && npm test        # Jest, 9 suites
cd frontend && npm ci && npm test        # Vitest, 17 files
cd frontend && npm run build             # must build cleanly
```

- Backend tests download a MongoDB binary on first run (`mongodb-memory-server`). In a sandbox without access to `fastdl.mongodb.org` they fail at startup; say so in the PR instead of claiming they passed.
- `npm run test:e2e` in `frontend` needs a running backend, a real database and test accounts in `TEST_*` env vars (see `PLAYWRIGHT_SETUP.md`). Only run it when those exist.
- No CI runs the tests. Write the results in the PR.
- If you add or change behaviour, add or update tests (`backend/__tests__/routes/` for routes, `frontend/src/__tests__/` for views and services).

## Server data: fetch first

The app has user accounts and all data lives on the server (Cosmos DB + Blob Storage). Pages must **fetch the newest server state before the user can view, edit or review it**: the student dashboard, the Phase 2 page, the PO dashboards and review pages load from the API when they open, and the admin panel loads a record by ID before its edit form fills in. Keep it that way:

- Never let a user edit or approve from cached or `sessionStorage` data. `sessionStorage` holds only who is logged in (role, email, name, userId).
- After a save, approval or delete, reload from the server rather than patching local state by guesswork.

## Things not to change

Unless the owner asks for it in so many words:

- The stack: Vue 3 + Vite, Express + Mongoose, Azure services. No TypeScript, no new framework.
- Route paths in `frontend/src/router.js` and API paths and response shapes in `backend/routes/` (tests and deployed clients rely on them).
- Role names `student`, `po`, `admin` and the route guards.
- Azure Blob as the only store for new uploads (no local-disk fallback).
- Database name `Phase1FormDB` in env examples and docs.
- The location of the runtime templates at the repo root.
- `app_location: "frontend/dist"` in the active Static Web Apps workflow.
- Never commit `.env` files, connection strings, passwords or test-account credentials. Test accounts are shared outside the repo.

## Decisions

What was chosen and why, so nobody undoes it by accident.

| Decision | Why |
|----------|-----|
| Vue 3 SPA + Express REST API, deployed as two Azure apps | Azure was the deployment target: Static Web Apps serves the built SPA, Web Apps runs Node. See `DEPLOYMENT.md`. |
| Cosmos DB with the MongoDB API, via Mongoose | Managed on Azure and works with the normal MongoDB driver; the same code runs against `mongodb-memory-server` in tests. |
| Uploads go to Azure Blob Storage only, no local fallback | So PO/Admin can open the same files from any device. If storage is not set up, uploads fail with a clear error instead of saving to local disk. Downloads use SAS links. See `backend/README.md`, "File Upload Persistence". |
| Runtime templates stay at the repo root | `server.js` resolves the Phase 2 template path from the root. Moving them needs a code change and a test. See `docs/FILE_ORGANIZATION.md`. |
| Session kept in `sessionStorage`, not `localStorage` | Login survives a page refresh but ends when the tab closes (`frontend/src/store/auth.js`). |
| Passwords hashed with bcrypt; `migratePasswords()` rehashes old plaintext ones on startup | Early test accounts were stored in plaintext; this upgrades them without a manual step. |
| Every account has a persistent 8-digit `userId` | Shown on the student dashboard and admin user list. Admin may set it, or the backend generates one; `backfill-userids.js` added it to old accounts. |
| Email via Azure Communication Services first, SMTP second | ACS works on Azure without an SMTP server; SMTP keeps local testing possible. |
| `GET /api/submissions` is paginated (`{ data, total, page, limit, pages }`) | The PO queue loads 20 rows at a time (max 100), filtered by year and status, instead of every record. |
| Vite proxies `/api` to `localhost:5002` in development | No CORS setup needed locally; production uses `VITE_API_BASE_URL`. |
| `azure-static-web-apps-purple-flower-01be3eb00.yml` is the active frontend deploy; `azure-static-web-apps.yml` is manual-only | Two active workflows deployed twice. The active one builds first, then uploads `frontend/dist`. |
| Role checks live in the frontend router only | Not a real decision: server-side auth was never built before the course ended. This is a known security gap (BUG-001 to BUG-003 in `docs/reports/Team-Todo-List.md`), not a design to copy. Server-side auth is the first thing to add if work restarts. |
