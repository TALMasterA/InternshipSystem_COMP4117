# Internship System — Backend API

Express.js REST API server connected to Azure Cosmos DB (MongoDB-compatible).

## Prerequisites

- Node.js >= 18
- A `backend/.env` file with `MONGODB_URI` set (see setup below)

## Setup

```bash
cd backend
npm install
```

Create `backend/.env` (use `.env.example` as a template):

```
MONGODB_URI=<connection-string-from-group-chat>
PORT=5002
```

> **The `.env` file is gitignored — create it locally, never commit it.**

## Start the Server

```bash
node server.js
```

Expected output on first run:
```
[db] Connected to database
[auth] Default users seeded
[server] Running on http://localhost:5002
```

## Folder Structure

```
backend/
├── server.js              # Entry point — connects DB, registers routes
├── package.json
├── web.config             # Azure Web Apps (IIS) config
├── .env.example           # Template for .env (safe to commit)
├── config/
│   └── database.js        # Mongoose connection (supports Cosmos DB + Atlas)
├── models/
│   ├── User.js            # User schema (student / po / admin)
│   ├── Submission.js      # Internship application schema (Phase 1)
│   └── Contract.js        # Signed contract schema (Phase 2)
├── routes/
│   ├── auth.js            # POST /api/login  — seeds default users on first run
│   ├── submissions.js     # Submission CRUD, approval, CSV/PDF download
│   ├── contracts.js       # Phase 2 contract upload & listing
│   └── exports.js         # Bulk PDF / CSV export
├── middleware/
│   └── upload.js          # Multer config (10 MB limit, PDF only for contracts)
├── data/
│   └── store.js           # Legacy in-memory store — unused, gitignored
└── uploads/               # Runtime uploaded files — gitignored
    └── contracts/
```

## API Endpoints

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/login` | Authenticate user, returns `{ role, name, email }` |
| GET | `/api/users` | List all users (admin) |
| POST | `/api/users` | Create user (admin) |
| DELETE | `/api/users/:id` | Delete user (admin) |

### Submissions
| Method | Path | Query Params | Description |
|--------|------|--------------|-------------|
| GET | `/api/submissions` | `page`, `limit`, `status`, `year`, `isCurrent` | Paginated list — returns `{ data, total, page, limit, pages }` |
| GET | `/api/submissions/years` | — | List of distinct academic years |
| GET | `/api/submission/:id` | — | Single submission detail |
| POST | `/api/submit-internship-form` | — | Student submits Phase 1 form |
| PATCH | `/api/submission/:id` | — | Admin edits any field |
| POST | `/api/submission/:id/approval` | — | PO approves or rejects |
| GET | `/api/submission/:id/download/csv` | — | Individual CSV download |
| GET | `/api/submission/:id/download/pdf` | — | Individual PDF download |

### Exports
| Method | Path | Query Params | Description |
|--------|------|--------------|-------------|
| GET | `/api/export/submissions/zip` | `year`, `status` | ZIP archive of individual PDFs |
| GET | `/api/export/applications/csv` | — | Bulk CSV export |
| GET | `/api/export/applications/pdf` | — | Bulk PDF export |

### Admin
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/stats` | Dashboard stats (totals, years) |
| POST | `/api/admin/import-students` | Import students from Excel (.xlsx) — field: `file` |
| POST | `/api/admin/send-email` | Send email to a student — body: `{ to, subject, body }` |

> **Note:** Requires SMTP env vars for email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

### Contracts (Phase 2)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/submit-contract` | Student uploads Phase 2 signed contract |
| GET | `/api/contracts` | List all contracts (PO Phase 2 queue) |

## Submission Model — Fields

New fields added in Phase 2:

| Field | Type | Description |
|-------|------|-------------|
| `studentEmail` | String | Student email (lowercase) |
| `academicYear` | String | e.g. `"2024-2025"` |
| `isCurrent` | Boolean | `true` = current student, `false` = past |
| `startDate` | String | Internship start date |
| `endDate` | String | Internship end date |

## Default Test Accounts

Stored in `Phase1FormDB.users` (Azure Cosmos DB). Password hashing is performed with bcrypt on first login if plaintext passwords are detected.

| Email | Password | Role |
|-------|----------|------|
| *(see your team's DB for actual accounts)* | | |

Roles supported: `student`, `po`, `admin`

## Tech Stack

- Node.js 18+ / Express.js
- Mongoose — MongoDB ODM
- Azure Cosmos DB (MongoDB-compatible API)
- Multer — file upload handling
- PDFKit — PDF generation
- dotenv — environment variable loading

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `MONGODB_URI is not set` | Create `backend/.env` with the correct connection string |
| SSL / TLS errors | `tlsAllowInvalidCertificates: true` is set in `config/database.js` |
| Port already in use | Server auto-increments port — check console for actual port used |
| File upload fails | Ensure `uploads/contracts/` directory exists with write permission |
