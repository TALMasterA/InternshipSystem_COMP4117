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

```env
MONGODB_URI=<connection-string-with-Phase1FormDB>
AZURE_STORAGE_CONNECTION_STRING=<your-storage-connection-string>
PORT=5002
```

If running on Azure Web Apps with a Connection string setting, the same value may be exposed with prefixes such as:
- `CUSTOMCONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `SQLAZURECONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `SQLCONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `MYSQLCONNSTR_AZURE_STORAGE_CONNECTION_STRING`
- `POSTGRESQLCONNSTR_AZURE_STORAGE_CONNECTION_STRING`

The backend automatically detects these prefixed variants.

Required database name: `Phase1FormDB`

> **The `.env` file is gitignored — create it locally, never commit it.**

## Start the Server

```bash
node server.js
```

Expected output on startup:
```
[db] Connected to database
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
│   ├── auth.js            # POST /api/login  — authentication & password migration
│   ├── submissions.js     # Submission CRUD, approval, CSV/PDF download
│   ├── contracts.js       # Phase 2 contract upload & listing
│   ├── exports.js         # Bulk PDF / CSV export
│   ├── admin.js           # Admin stats/import/email
│   └── uploads.js         # Direct Azure upload + SAS URL endpoints
├── middleware/
│   └── upload.js          # Multer config (10 MB limit, PDF only for contracts)
└── uploads/               # Runtime uploaded files — gitignored
    └── contracts/
```

## API Endpoints

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/login` | Authenticate user, returns `{ role, name, email, userId }` |
| GET | `/api/users` | List all users (admin) |
| POST | `/api/users` | Create user (admin). Accepts optional `userId` (8 digits); auto-generated if omitted |
| DELETE | `/api/users/:id` | Delete user (admin) |

### Submissions
| Method | Path | Query Params | Description |
|--------|------|--------------|-------------|
| GET | `/api/submissions` | `page`, `limit`, `status`, `year`, `isCurrent` | Paginated list — returns `{ data, total, page, limit, pages }` (each item includes student profile fields such as `studentId`, `studentEmail`, and `programme`) |
| GET | `/api/submissions/years` | — | List of distinct academic years |
| GET | `/api/submission/:id` | — | Single submission detail |
| POST | `/api/submit-internship-form` | — | Student submits Phase 1 form |
| POST | `/api/submission-phase2` | — | Student submits Phase 2 agreement |
| PATCH | `/api/submission/:id` | — | Admin edits any field |
| POST | `/api/submission/:id/approval` | — | PO approves or rejects |
| POST | `/api/submission/:id/phase2-approval` | — | PO/Admin approves or rejects Phase 2 |
| DELETE | `/api/submission/:id` | — | Admin deletes a submission (Phase 1 or Phase 2 record) |
| GET | `/api/submission/:id/download/csv` | — | Individual CSV download |
| GET | `/api/submission/:id/download/pdf` | — | Individual PDF download (structured printable layout) |
| GET | `/api/submission/:id/download/supporting-file` | — | Download/open student uploaded Phase 1 document |
| GET | `/api/submission/:id/download/phase2-pdf` | — | Download/open student uploaded Phase 2 agreement |

### Exports
| Method | Path | Query Params | Description |
|--------|------|--------------|-------------|
| GET | `/api/export/submissions/zip` | `year`, `status` | ZIP archive of individual PDFs |
| GET | `/api/export/applications/csv` | — | Bulk CSV export |
| GET | `/api/export/applications/pdf` | — | Bulk PDF export (summary + card-style details) |

### Uploads (Azure Blob helper routes)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/upload` | Upload a single file to Azure Blob Storage |
| GET | `/api/download/:blobName` | Get SAS URL for a blob |

### Admin
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/stats` | Dashboard stats (totals, years) |
| POST | `/api/admin/import-students` | Import students from Excel (.xlsx) — field: `file` |
| POST | `/api/admin/send-email` | Send email to a student — body: `{ to, subject, body }` |
| GET | `/api/admin/email-config` | Check email configuration status |

> **Note:** Requires email service configuration. Options:
> - **Azure Communication Services** (preferred): `AZURE_COMMUNICATION_CONNECTION_STRING`, `AZURE_EMAIL_SENDER`
> - **SMTP**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

## Automatic Email Notifications

The system sends automatic emails in the following scenarios:

| Trigger | Recipients | Description |
|---------|------------|-------------|
| User created via Admin Panel | New user | Enrollment welcome email with login instructions |
| Phase 1 form submitted/resubmitted | All PO/admin users | Notification to review the new submission |
| Phase 1 approved by PO | Student | Congratulations email with instructions to proceed to Phase 2 |
| Phase 1 rejected by PO | Student | Notification with feedback and instructions to resubmit |

### Contracts (Phase 2)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/submit-contract` | Legacy contract upload endpoint (stored in Azure Blob Storage) |
| GET | `/api/contracts` | List all contracts (PO Phase 2 queue) |

## File Upload Persistence

- Uploaded supporting documents and Phase 2 agreements are stored in Azure Blob Storage only.
- Legacy contract uploads via `/api/submit-contract` are also stored in Azure Blob Storage only.
- If `AZURE_STORAGE_CONNECTION_STRING` is missing or Azure upload fails, upload endpoints return an error and do not fall back to local disk.
- PO/Admin review pages use API download endpoints backed by Azure SAS links so documents remain accessible across devices.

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

Each user record also has a unique 8-digit `userId` (for all roles: `student`, `po`, `admin`). Existing users are auto-backfilled on backend startup if `userId` is missing or invalid.

If you need to backfill immediately without restarting the server, run: `node backfill-userids.js`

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
| File upload fails | Verify `AZURE_STORAGE_CONNECTION_STRING` (or Azure-prefixed variants like `CUSTOMCONNSTR_*` / `SQLAZURECONNSTR_*`) is set and valid in runtime environment |
