# COMP4117 / HSWB3005 Internship System

A full-stack internship application management system built with Vue.js 3 (frontend) and Express.js + MongoDB (backend).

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
│       └── teammate-issue-brief-2026-03-25.md
├── .github/workflows/               # GitHub Actions (Azure deployment)
├── DEPLOYMENT.md                    # Deployment guide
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

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@internship.com` | `Admin@1234` |
| PO (Teacher) | `teacher@internship.com` | `Teacher@1234` |
| Student | `student@internship.com` | `Student@1234` |

> **Development-stage policy:** all accounts use role-based default passwords:  
> - All **student** accounts → `Student@1234`  
> - All **po** accounts → `Teacher@1234`  
> - All **admin** accounts → `Admin@1234`  
>  
> If you add a user directly in MongoDB, set a plaintext password first.  
> The server automatically hashes plaintext passwords on startup/login.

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

# 5. Commit changes
git add .
git commit -m "describe your changes"
git push origin main
```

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

## 🤖 Copilot Agent Skills

Repository skills are stored under `.github/skills/` and are intended to speed up common development tasks (backend changes, frontend changes, release checks, and documentation sync).

---

## ✨ Recent Feature Updates

### Student Dashboard
- Loads the logged-in student's real submission from the database (matched by email)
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
- `POST /api/admin/send-email` — SMTP email dispatch (requires `SMTP_*` env vars)
- [Prototype Files](prototypes/README.md)
