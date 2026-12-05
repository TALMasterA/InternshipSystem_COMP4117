# COMP4117 / HSWB3005 Internship System

A full-stack web app that runs the summer-internship approval process for the HSWB3005 programme at Hong Kong Baptist University (HKBU). Built with Vue.js 3 (frontend) and Express.js + MongoDB (backend), deployed on Azure.

It was built as a **group project** for the COMP4117 course (Spring 2026). Several team members committed to this repository, so the work here is the team's, not one person's.

> **Status: finished, archived.** The course ended in April 2026. The last commit (15 Apr 2026) passed the end-to-end test run. See [Current status](#-current-status) for what works and the known problems.

---

## 🎯 What It Does

The system replaces a paper-and-email process with two online phases:

| Phase | Student does | Programme Office (PO) / Admin does |
|-------|--------------|-------------------------------------|
| **Phase 1 — Pre-internship approval** | Fills in the internship information form (questions Q1–Q13 from the HSWB3005 template) and uploads a supporting document | Reviews the submission, approves or rejects it with a note, downloads it as PDF/CSV |
| **Phase 2 — Final agreement** | Downloads the agreement template, signs it, uploads the signed PDF | Reviews the agreement, approves or rejects it |

There are three roles:

- **Student** — submits forms and sees their own status on a dashboard.
- **PO (Programme Office)** — review queues for Phase 1 and Phase 2, filters by academic year, bulk PDF (ZIP) and CSV export.
- **Admin** — everything a PO can do, plus user management, editing any record, Excel import of students, and sending emails.

Uploaded files go to Azure Blob Storage. Form data goes to Azure Cosmos DB (MongoDB API). Email notifications use Azure Communication Services, or SMTP as a fallback.

The flow diagram is in [`4117systemflow.jpeg`](4117systemflow.jpeg).

---

## 📁 Project Structure

```
InternshipSystem_COMP4117/
├── frontend/                        # Vue.js 3 SPA
│   ├── src/
│   │   ├── views/                   # Page-level Vue components
│   │   │   ├── Login.vue
│   │   │   ├── StudentDashboard.vue    # ← loads real DB data by student email
│   │   │   ├── SubmissionForm.vue
│   │   │   ├── ReviewSubmission.vue
│   │   │   ├── StudentPhase2Contract.vue
│   │   │   ├── PODashboard.vue          # ← year filter, pagination, ZIP download
│   │   │   ├── PODashboardPhase2.vue
│   │   │   ├── POReviewDetails.vue
│   │   │   ├── POReviewDetailsPhase2.vue
│   │   │   └── AdminPanel.vue           # ← edit records, Excel import, email
│   │   ├── store/
│   │   │   └── auth.js              # Reactive auth singleton (sessionStorage)
│   │   ├── config/
│   │   │   └── api.js               # API base URL
│   │   ├── App.vue                  # Root component + CSS variables
│   │   ├── main.js
│   │   └── router.js                # Vue Router 4 with navigation guards
│   ├── vite.config.js               # Vite + proxy config
│   ├── staticwebapp.config.json     # Azure Static Web Apps config
│   └── package.json
├── backend/                         # Express.js API server
│   ├── server.js                    # Entry point — loads env, connects DB
│   ├── config/
│   │   └── database.js              # Mongoose connection (Cosmos DB compatible)
│   ├── models/
│   │   ├── User.js                  # User schema
│   │   ├── Submission.js            # Internship submission schema
│   │   └── Contract.js              # Phase 2 contract schema
│   ├── routes/
│   │   ├── auth.js                  # POST /api/login, user CRUD
│   │   ├── submissions.js           # Submission CRUD, approval, paginated list, ZIP
│   │   ├── contracts.js             # Contract upload/listing
│   │   ├── exports.js               # Bulk CSV/PDF export
│   │   ├── admin.js                 # Import students (Excel), send email, stats
│   │   └── uploads.js               # Direct Azure upload + SAS download helper routes
│   ├── middleware/
│   │   └── upload.js                # Multer file upload config
│   ├── web.config                   # Azure Web Apps config
│   ├── .env                         # ⚠️ LOCAL ONLY — gitignored, never commit
│   ├── .env.example                 # Template for teammates
│   └── package.json
├── prototypes/                      # HTML UI reference files (not served)
│   ├── auth/
│   ├── student/
│   ├── po/
│   └── README.md
├── docs/
│   ├── FILE_ORGANIZATION.md
│   ├── reference/
│   │   └── required-submission-content.md
│   └── reports/
│       ├── e2e-checklist-evidence.md
│       └── Team-Todo-List.md        # Known bugs and open tasks (Mar 2026)
├── .github/workflows/               # GitHub Actions (Azure deployment)
├── DEPLOYMENT.md                    # Deployment guide
├── DESIGN_SPECIFICATION.md          # Screens, roles, workflow states
├── AGENTS.md                        # Rules for AI coding agents (CLAUDE.md points here)
└── README.md                        # This file
```

Note: runtime template files (`Appendix A Application form and agreement template_WH 2.docx` and related reference forms) are intentionally kept at repository root because backend download paths currently resolve from root.

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- A `backend/.env` file with your `MONGODB_URI` (see [Setup](#️-required-setup-before-running) below)

### Start the backend

```bash
cd backend
npm install
node server.js
# Expected output:
# [db] Connected to database
# [auth] Default users seeded
# [server] Running on http://localhost:5002
```

### Start the frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## ⚠️ Required Setup Before Running

**Every team member must complete these steps locally before the system will work.**

### 1. Create `backend/.env`

Create a file at `backend/.env` (this file is gitignored — never commit it):

```env
MONGODB_URI=mongodb://<username>:<password>@<account>.mongo.cosmos.azure.com:10255/Phase1FormDB?ssl=true&replicaSet=globaldb&retrywrites=false&maxIdleTimeMS=120000&appName=@<account>@
PORT=5002
```

> Get the connection string from the team WhatsApp group.  
> See `backend/.env.example` for the expected format.

### 2. Verify the database connection

Before starting the full system, confirm the connection works:

```bash
cd backend
node -e "
require('dotenv').config();
const connectDB = require('./config/database.js');
connectDB().then(() => {
  console.log('[SUCCESS] Database connected!');
  process.exit(0);
}).catch((e) => {
  console.error('[ERROR] Connection failed:', e.message);
  process.exit(1);
});
"
```

Expected output:
```
[db] Connected to database
[SUCCESS] Database connected!
```

If it fails, check:
- `backend/.env` exists and is in the right folder
- `MONGODB_URI` was copied correctly (no extra spaces or missing characters)
- Your network allows outbound connections on port 10255

### 3. Start the full system

Open two separate terminals:

**Terminal 1 — Backend API:**
```bash
cd backend
node server.js
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

### 4. Test login

Open `http://localhost:5173` and log in with one of these test accounts:

View the Excel chart in the WhatsApp group for each account email and password for testing.

---

## 🏗️ Deployment Architecture

| Component | Platform | Config File |
|-----------|----------|-------------|
| Frontend | Azure Static Web Apps | `frontend/staticwebapp.config.json` |
| Backend | Azure Web Apps (Node.js) | `backend/web.config` |
| Database | Azure Cosmos DB (MongoDB API) | `backend/.env` → `MONGODB_URI` |

Deployments are triggered automatically by pushes to `main` via GitHub Actions (`.github/workflows/`).

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vue.js 3, Vue Router 4, Vite |
| Backend | Node.js 18, Express.js 4 |
| Database | MongoDB / Azure Cosmos DB (Mongoose ODM) |
| File upload | Multer + Azure Blob persistence (required for submitted documents) |
| PDF export | PDFKit |
| Deployment | Azure Static Web Apps + Azure Web Apps |

---

## 🔄 Development Workflow

```bash
# 1. Clone the repo
git clone https://github.com/TALMasterA/InternshipSystem_COMP4117.git
cd InternshipSystem_COMP4117

# 2. Create backend/.env (see above)

# 3. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 4. Run both servers (two terminals)
cd backend && node server.js
cd frontend && npm run dev

# 5. Commit on a branch and open a pull request
git checkout -b my-change
git add .
git commit -m "describe your changes"
git push -u origin my-change
# Then open a PR into main. Do not push to main directly:
# a push to main deploys to Azure (see Deployment Architecture).
```

---

## 🧪 Testing

| Command | What it runs | Needs |
|---------|--------------|-------|
| `cd backend && npm test` | Jest + Supertest route, model and util tests (9 suites) | Downloads a MongoDB binary for `mongodb-memory-server` on first run (needs access to `fastdl.mongodb.org`) |
| `cd frontend && npm test` | Vitest view, service, store and router tests (17 files) | Nothing extra |
| `cd frontend && npm run build` | Production build into `frontend/dist/` | Nothing extra |
| `cd frontend && npm run test:e2e` | Playwright end-to-end flows | Running backend with a real database, and test accounts in `TEST_*` env vars — see [PLAYWRIGHT_SETUP.md](PLAYWRIGHT_SETUP.md) |

GitHub Actions only build and deploy; they do not run the tests. Run them yourself before you merge.

---

## 🛠️ Troubleshooting

| Problem | Likely Cause | Fix |
|---------|-------------|-----|
| `Cannot connect to database` | Missing or wrong `.env` | Check `backend/.env` exists with correct `MONGODB_URI` |
| Frontend shows blank page | CSS/route issue | Check browser console; ensure `npm run dev` is running |
| `EADDRINUSE: port 5002` | Port already in use | Stop the process using port 5002 (Windows: `netstat -ano | findstr :5002`) |
| File upload fails with "Azure Blob storage is required for document uploads." | Missing/incorrect storage connection string in deployed backend | Set `AZURE_STORAGE_CONNECTION_STRING` in Azure Web App settings, or set App Service Connection string name `AZURE_STORAGE_CONNECTION_STRING` (runtime may expose prefixed variants such as `CUSTOMCONNSTR_*` or `SQLAZURECONNSTR_*`) |
| API 404 in production | Wrong Static Web Apps app location | Confirm `.github/workflows/azure-static-web-apps-purple-flower-01be3eb00.yml` uses `app_location: "frontend/dist"` |

---

## 📚 Documentation

- [Frontend Guide](frontend/README.md)
- [Backend Guide](backend/README.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Design Specification](DESIGN_SPECIFICATION.md)
- [Playwright E2E Setup](PLAYWRIGHT_SETUP.md)
- [Prototype Files](prototypes/README.md)
- [Rules for AI coding agents](AGENTS.md)

## 🤖 Copilot Agent Skills

Repository skills are stored under `.github/skills/` and are intended to speed up common development tasks (backend changes, frontend changes, release checks, and documentation sync).

The rules for any AI coding agent (Copilot, Claude, Codex and others) are in [AGENTS.md](AGENTS.md). `CLAUDE.md` and `.github/copilot-instructions.md` point to it.

---

## ✨ Recent Feature Updates

### Student Dashboard
- Loads the logged-in student's real submission from the database (matched by email)
- Shows the logged-in account's persistent 8-digit user ID in the dashboard header
- Displays current Status badge: **Pending / Approved / Rejected**
- Shows a red rejection-reason alert box when status is Rejected
- Shows a submission summary table (organization, dates, supervisor, etc.)
- Shows dynamic progress steps based on submission status

### PO Dashboard
- Paginated submissions table (20 per page) with Prev/Next + page number controls
- **Year filter** — dropdown populated from distinct academic years in DB
- **Current / Past student toggle** — `isCurrent` flag on submissions
- **📦 Download All PDFs** button — generates a ZIP archive via `GET /api/export/submissions/zip?year=…`
- Individual PDF download (📄) button per row
- Admin link in header visible to `admin` role users

### Admin Panel  (`/admin` — requires `admin` role)
- **Stats cards**: total, pending, approved, rejected submissions and user count
- **User Management**: each account shows a unique 8-digit `userId` (all roles)
- **Create User**: admin can optionally enter an 8-digit `userId`; if omitted, backend auto-generates one
- **Edit Submission**: load any record by ID, edit all fields including Status, PO Note/rejection reason, save via `PATCH /api/submission/:id`
- **Email Student**: one-click email to a student after reviewing their record
- **Excel Import**: upload a `.xlsx` file to bulk-create submission records
- **Bulk Email**: send a notification to a comma-separated list of email addresses

### API Additions
- `GET /api/submissions` now returns paginated `{ data, total, page, limit, pages }` instead of a bare array
- `GET /api/submissions/years` — list of distinct academic years
- `PATCH /api/submission/:id` — admin edit endpoint
- `GET /api/export/submissions/zip` — ZIP of individual PDFs (`?year` + `?status` filters)
- `GET /api/admin/stats` — dashboard stats
- `POST /api/admin/import-students` — Excel import
- `POST /api/admin/send-email` — email dispatch (Azure Communication Services, or SMTP via `SMTP_*` env vars)

---

## 📌 Current Status

_Last updated: 5 December 2026._

**Done (finished for the course, April 2026)**
- Phase 1 and Phase 2 flows for students, PO and admin, with role-based routes in the frontend.
- Uploads to Azure Blob Storage, data in Cosmos DB (`Phase1FormDB`), PDF/CSV/ZIP exports, Excel import.
- Email notifications for submissions and reviews (Azure Communication Services or SMTP).
- Unified UI design across all pages; Playwright end-to-end flows passed on 15 Apr 2026.

**In progress**
- Nothing. The repository is archived after the course.

**Next (only if the project is picked up again)**
- Server-side authentication and role checks (the main gap, see below).
- The other items in [docs/reports/Team-Todo-List.md](docs/reports/Team-Todo-List.md).
- Run the tests in CI on pull requests.

**Known problems**
- **No server-side auth.** Login checks the password, but the API routes do not check who is calling. Role checks happen only in the frontend router (`frontend/src/router.js`), and the session is kept in `sessionStorage`. Anyone who can reach the API can read or change data. This is BUG-001 to BUG-003 in the Team Todo List.
- Other open items from the Team Todo List (Mar 2026): input validation, CSV export injection, contract ownership checks, rate limiting on bulk email, missing DB indexes. They were found by AI review and not all were confirmed by the team.
- Backend tests need to download a MongoDB binary, so they fail on machines without internet access to `fastdl.mongodb.org`.
- The Azure resources may no longer be running, so the live URLs may not work.
