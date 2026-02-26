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
│   │   │   ├── StudentDashboard.vue
│   │   │   ├── SubmissionForm.vue
│   │   │   ├── ReviewSubmission.vue
│   │   │   ├── StudentPhase2Contract.vue
│   │   │   ├── PODashboard.vue
│   │   │   ├── PODashboardPhase2.vue
│   │   │   └── POReviewDetails.vue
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
│   │   ├── auth.js                  # POST /api/login, user seed
│   │   ├── submissions.js           # Submission CRUD + approval
│   │   ├── contracts.js             # Contract upload/listing
│   │   └── exports.js               # Bulk CSV/PDF export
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
├── .github/workflows/               # GitHub Actions (Azure deployment)
├── DEPLOYMENT.md                    # Deployment guide
└── README.md                        # This file
```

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

```
MONGODB_URI (on whatsapp)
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
| Student | `student@example.com` | `password123` |
| Programme Officer (PO) | `po@example.com` | `password123` |
| Admin | `admin@example.com` | `admin123` |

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
| File upload | Multer |
| PDF export | PDFKit |
| Deployment | Azure Static Web Apps + Azure Web Apps |

---

## 🔄 Development Workflow

```bash
# 1. Clone the repo
git clone https://github.com/TALMasterA/InternshipSystemScreenGen.git
cd InternshipSystem_COMP4117-1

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
| `EADDRINUSE: port 5002` | Port already in use | Kill the other process: `lsof -ti:5002 \| xargs kill` |
| File upload fails | `uploads/` missing | Create the folder: `mkdir backend/uploads` |
| API 404 in production | Wrong `app_location` | Confirm `.github/workflows` uses `app_location: "frontend"` |

---

## 📚 Documentation

- [Frontend Guide](frontend/README.md)
- [Backend Guide](backend/README.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Prototype Files](prototypes/README.md)
