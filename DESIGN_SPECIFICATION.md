# HSWB3005 Internship System - Design Specification

## Overview
This document describes the complete Pencil prototype for the HSWB3005 Summer Internship System, covering both Phase 1 (Pre-Internship Approval) and Phase 2 (Final Approval) workflows.

---

## Quick Start & Run Guide (VS Code)

> **Last verified:** 26 February 2026 — all APIs and UI routes confirmed working.

### Prerequisites

| Requirement | Minimum Version |
|-------------|-----------------|
| Node.js     | 16.0.0          |
| npm         | 8.0.0           |

Download Node.js (which includes npm) from [https://nodejs.org](https://nodejs.org).

---

### Step 1 — Open the Project in VS Code

1. Open **VS Code**.
2. Go to **File → Open Folder…** and select the `InternshipSystem_COMP4117` folder.
3. VS Code will load the entire project workspace.

> **Tip:** Install the recommended extensions when prompted:
> - **Volar** (`Vue.volar`) — Vue 3 language support
> - **ESLint** (`dbaeumer.vscode-eslint`) — code linting

---

### Step 2 — Open Two Integrated Terminals

Use the VS Code integrated terminal (**Terminal → New Terminal**, or `` Ctrl+` ``).

You need **two separate terminals** — one for the backend and one for the frontend.

Open a second terminal with the **+** icon in the Terminal panel.

---

### Step 3 — Start the Backend Server

In **Terminal 1**:

```bash
cd backend
npm install
node server.js
```

Expected output:
```
Server running on http://localhost:5002
```

> If port 5002 is busy, the server automatically tries the next available port (5003, 5004, …) and prints the actual URL.

---

### Step 4 — Start the Frontend Dev Server

In **Terminal 2**:

```bash
cd frontend
npm install
npm run dev
```

Expected output:
```
VITE v4.x.x  ready in ~200ms

  ➜  Local:   http://localhost:5173/
```

> If port 5173 is busy, Vite automatically moves to 5174, 5175, … and prints the actual URL.

---

### Step 5 — Open the Application

Open your browser and navigate to the URL shown by Vite (e.g. **http://localhost:5173**).

The app redirects automatically to the login page.

---

### Test Accounts (Development Stage)

| Role | Email | Password | Landing Page after Login |
|------|-------|----------|--------------------------|
| Student | `student@internship.com` (or any student account) | `Student@1234` | `/student-dashboard` |
| Programme Officer | `teacher@internship.com` (or any po account) | `Teacher@1234` | `/po-dashboard` |
| Admin | `admin@internship.com` (or any admin account) | `Admin@1234` | `/admin` |

All user accounts are assigned a unique 8-digit `userId` in `Phase1FormDB.users` (applies to student, PO, and admin roles).
When creating users from the Admin panel, admins can provide an 8-digit `userId`; if left blank, the backend assigns one automatically.

Database requirement: all runtime data must be stored in `Phase1FormDB`.

---

### Available Application Routes

| URL Path | Component | Accessible By |
|----------|-----------|---------------|
| `/login` | Login | All |
| `/student-dashboard` | Student Dashboard | Student |
| `/submission-form` | Internship Submission Form | Student |
| `/review-submission` | Review Submission | Student |
| `/po-dashboard` | PO Review Dashboard (Phase 1) | PO / Admin |
| `/po-dashboard-phase2` | PO Dashboard Phase 2 | PO / Admin |
| `/po-review-details/:id` | PO Review Details | PO / Admin |
| `/student-phase2-contract` | Student Phase 2 Contract | Student |

---

### Backend API Endpoints (Verified ✅)

All endpoints run on `http://localhost:5002`. The frontend Vite dev server proxies `/api/*` requests to the backend automatically — no manual CORS configuration required.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/login` | Authenticate user, returns `{ role, name, email, userId }` |
| `POST` | `/api/submit-internship-form` | Submit new internship application (multipart) |
| `POST` | `/api/submission-phase2` | Upload Phase 2 signed agreement |
| `GET`  | `/api/submissions` | List all submissions (PO queue) |
| `GET`  | `/api/submission/:id` | Get single submission detail |
| `POST` | `/api/submission/:id/approval` | Approve or reject a submission |
| `POST` | `/api/submission/:id/phase2-approval` | Approve or reject a Phase 2 agreement |
| `GET`  | `/api/submission/:id/download/supporting-file` | Open/download Phase 1 uploaded supporting document |
| `GET`  | `/api/submission/:id/download/phase2-pdf` | Open/download Phase 2 uploaded agreement |
| `GET`  | `/api/submission/:id/download/csv` | Download single submission as CSV |
| `GET`  | `/api/submission/:id/download/pdf` | Download single submission as PDF |
| `GET`  | `/api/export/applications/pdf` | Export all applications as PDF report |
| `GET`  | `/api/export/applications/csv` | Export all applications as CSV |

---

### Troubleshooting

| Problem | Solution |
|---------|----------|
| `npm install` fails | Check Node.js version with `node -v` (must be ≥ 16) |
| Port already in use | The server auto-retries next port; check terminal output for actual URL |
| Frontend can't reach API | Ensure backend is running first; Vite proxies `/api` to `localhost:5002` |
| Blank page in browser | Check Vite terminal for compilation errors; check browser console |
| Module not found | Delete `node_modules/` and re-run `npm install` in that folder |

---

## Design System & Variables

### Color Palette
- **Primary**: `$color-primary` (#0066CC) - Main CTA, links, primary actions
- **Success**: `$color-success` (#16A34A) - Approved/passed validation states
- **Warning**: `$color-warning` (#EAB308) - Pending submissions, caution states
- **Error**: `$color-error` (#DC2626) - Rejected submissions, validation errors
- **Foreground**: `$color-foreground` (#1F2937) - Primary text
- **Foreground Secondary**: `$color-foreground-secondary` (#6B7280) - Secondary text, labels
- **Background**: `$color-background` (#FFFFFF) - Default background
- **Background Secondary**: `$color-background-secondary` (#F5F5F5) - Cards, form containers
- **Border**: `$color-border` (#E5E7EB) - Dividers, borders

### Spacing Scale
- `$spacing-xs`: 4px
- `$spacing-sm`: 8px
- `$spacing-md`: 16px
- `$spacing-lg`: 24px
- `$spacing-xl`: 32px

### Border Radius
- `$radius-sm`: 4px - Small elements
- `$radius-md`: 8px - Cards, input fields
- `$radius-lg`: 12px - Large containers, modals

---

## Screen Inventory

### 1. Login Screen (1024x768)
**Purpose**: User authentication and role selection\
**Key Components**:
- Centralized login card (400px width)
- Email and password input fields
- Primary "Sign In" button
- Role selection guidance text
- Branding: "Internship System" title with "HSWB3005 Summer Internship" subtitle

**User Flow**: Users enter credentials and select their role (Student or Programme Office)

---

### 2. Student Dashboard (1024x768)
**Purpose**: Display submission progress and status at a glance\
**Key Components**:
- Page header with student name and ID (John Doe - S1234567)
- Status card showing current step (e.g., "In Progress - Step 1 of 3")
- Form progress tracker with visual step indicators:
  - Step 1: ✓ Completed (green checkmark)
  - Step 2: 2 Current (blue circle indicator)
  - Step 3: 3 Pending (numbered indicator)

**User Flow**: Students see their progress and access the next form step

---

### 3. Internship Information Submission Form (900px variable height)
**Purpose**: Single-page form for students to submit complete internship information\
**Form Structure**: Three organized sections with clear visual separation

**Section 1: Student Details**
- Full Name (required) - Text input
- Student ID (required) - Text input
- Programme & Concentration (required) - Dropdown selector
  - HSWB Health and Social Wellness
  - HSWB Health Technology and Informatics

**Section 2: Internship Details**
- Organization Name (required) - Text input
- Position Title (required) - Text input
- Internship Duration (required) - Text input (e.g., "June - August 2024")
- Working Hours per Week (required) - Number input
- Organization Website (optional) - Text input
- Supervisor Name (Q9, required) - Text input
- Supervisor Email (required) - Email input
- Supervisor Phone (required) - Phone input
- Supporting Documents (Q10, optional) - File upload (drag-and-drop area with dashed border)

**Section 3: Internship Description & Declaration**
- Q11: Internship Description & Alignment with Programme (required) - Textarea (300-word limit)
  - Character counter: "0 / 300 characters"
  - Placeholder text for guidance
- Q12: Declaration Checkbox - "I confirm I have not yet started this internship and will only begin after receiving final approval from the Programme Office."
- Q13: Declaration Checkbox - "I understand that failure to comply with submission guidelines may result in no academic credit."

**Form Layout**:
- Page header with title and instructions
- Three clearly separated sections with gray backgrounds and rounded borders
- Each section has a bold title bar with bottom border separator
- Two-column layouts for related fields (Duration + Hours, Email + Phone)
- File upload with dashed border box
- Bottom action buttons: Reset | Submit (success green button)

**Validation**:
- All required fields marked with asterisk (*)
- Email format validation for supervisor email
- Phone format validation
- Character limit enforcement for description (300 words max)
- All declarations must be checked
- Student ID format validation
- Description cannot be empty

**User Flow**: Single-page submission reduces friction - students enter all information and submit once at the end

---

### 4. PO Review Dashboard (1200x768)
**Purpose**: Programme Office staff view submissions queue and make approval decisions\
**Key Components**:
- Page header: "Internship Submissions - Review Queue"
- User role indicator: "Programme Office"
- Filter controls: "All Submissions" dropdown button
- Table with columns:
  - Student (200px) - Student name
  - Organization / Position (fill container) - Org name and position
  - Status (120px) - Status badge (Pending = warning yellow, Approved = success green)
  - Action (100px) - "Review" button (primary blue)

**Sample Data Row**:
- John Doe | Tech Corp / Software Engineer | Pending | [Review Button]

**Table Layout**:
- Header row with gray background
- Data rows with bottom border separator
- Status shown as badge with rounded corners
- Each row 56px height for comfortable touch targets

**User Flow**: PO staff scan submissions and click Review to assess each one

---

### 7. PO Review Details (1000x900)
**Purpose**: Full review interface for PO to approve/reject submissions\
**Sections**:

**Header**:
- Title: "Review: John Doe - Tech Corp"
- Back link: "← Back to Queue"

**Validation Checklist** (card):
- ✓ Internship aligns with HSWB3005 objectives
- ✓ Sufficient detail for academic assessment
- ✓ Start date confirmed - not started yet

**Submission Information** (card):
- Display fields in two columns:
  - Student: John Doe (S1234567)
  - Organization: Tech Corp Ltd
  - Position: Software Engineer Intern
  - Duration: June - August 2024

**PO Feedback** (card):
- Label: "PO Feedback (if rejecting)"
- Textarea for rejection/revision feedback

**Decision Section**:
- Two action buttons at bottom:
  - Reject button (red outline)
  - Approve button (green filled)

**User Flow**: PO reviews validation checks, sees submission details, then decides to approve or reject

---

### 8. Approval Decision Screen (900x700)
**Purpose**: Confirmation screen after approval/rejection\
**Key Components**:
- Large success icon (circle with checkmark) in success color
- Title: "Decision Confirmed"
- Description: "Approval has been processed. The student will receive an email notification."
- Info card with primary blue background:
  - Next Step: "Phase 2: Final Approval - Student must submit signed agreement"
- "Back to Dashboard" button

**User Flow**: Confirmation of action with next steps guidance

---

## User Roles & Permissions

### Student Role
- **Access**: Forms (Steps 1-3), Dashboard, View submission status
- **Actions**: Submit new internship, Edit submission (if rejected), View approval status
- **Cannot**: Approve/reject submissions, View other students' submissions

### Programme Office Role
- **Access**: Review Dashboard, Review Details screen, Approval/Rejection
- **Actions**: View all submissions, Approve/reject, Send feedback, Export submissions
- **View All**: Student submissions in the queue with filtering

---

## Workflow States & Transitions

### Phase 1: Pre-Internship Approval
1. **Student Submits** → Fills 3-step form → Submission enters queue
2. **PO Review** → Reviews validation checklist → Approves or Rejects
3. **Student Notification** → Email sent with outcome
4. **If Rejected**: Student modifies form and resubmits
5. **If Approved**: Proceeds to Phase 2

### Phase 2: Final Approval
- Student submits signed agreement
- PO Director verifies and endorses
- Final confirmation sent to student

---

## Key Design Principles

1. **Progressive Disclosure**: Multi-step form reduces cognitive load
2. **Clear Status Indication**: Visual badges and progress trackers show state at a glance
3. **Validation Transparency**: PO checklist shows exact criteria being assessed
4. **Accessibility**: 
   - Clear labels and required field indicators
   - Proper color contrast for all text
   - Descriptive button labels
5. **Responsive Forms**: Two-column layouts adapt to content
6. **Error Guidance**: Character counters, format hints, validation messages

---

## Form Validation Rules

### Step 1 - Student Details
- Full Name: Required, 2-100 characters
- Student ID: Required, format S[7 digits]
- Programme: Required, selection from dropdown

### Step 2 - Internship Details
- Organization Name: Required, 2-255 characters
- Position Title: Required, 2-100 characters
- Duration: Required, date range format
- Hours per Week: Required, numeric 1-60
- Website: Optional, valid URL format if provided
- Supervisor Name: Required, 2-100 characters
- Supervisor Email: Required, valid email format
- Supervisor Phone: Required, valid phone format
- Documents: Optional, accepted formats (PDF, DOC, DOCX, JPG, PNG)

### Step 3 - Declaration
- Description: Required, max 300 words
- Both declarations: Must be checked (required)

---

## Responsive Considerations

**Current Design is Desktop-Focused** (1024px minimum width):
- Login: 1024x768 centered modal approach
- Student Forms: 800px width (centered on larger screens)
- Dashboards: Full-width responsive tables

**Future Mobile Consideration**:
- Stack two-column layouts vertically
- Full-width form inputs
- Reduce padding for touch targets on small screens
- Dropdown selectors become native selects on mobile

---

## Accessibility Checklist

- [ ] All form inputs have associated labels
- [ ] Required fields marked with asterisk (*)
- [ ] Color not the only indicator (using text + icons)
- [ ] Keyboard navigation support (all buttons accessible)
- [ ] Focus indicators on interactive elements
- [ ] Form validation errors highlighted with text
- [ ] Success messages announced to screen readers
- [ ] Sufficient color contrast (WCAG AA minimum)

---

## Implementation Status

### Completed ✅
- **Interactive Frontend (Vue.js 3)**: All screens implemented as Vue SPA with Vue Router
  - All page-level components organised under `src/views/`
  - Reusable sub-components directory at `src/components/` (ready for future additions)
  - Centralised auth state in `src/store/auth.js` (sessionStorage persistence)
  - API layer abstracted into `src/services/` (auth, submissions, contracts)
  - Route guards: unauthenticated → redirected to `/login`; wrong role → redirected to own dashboard
- **Backend API (Express.js)**: Full REST API on port 5002
  - Modular `routes/` folder: `auth.js`, `submissions.js`, `contracts.js`, `exports.js`, `admin.js`, `uploads.js`
  - Shared `middleware/upload.js` for multer config
  - `server.js` is a clean ~100-line entry point
- **Dev API Proxy**: Vite proxies `/api` to backend — no CORS issues in development
- **File Storage**: All uploaded documents (Phase 1 supporting files, Phase 2 agreements, and legacy contract endpoint uploads) are persisted in Azure Blob Storage
- **Data Persistence**: Users/submissions/contracts persisted in MongoDB (`Phase1FormDB`)
- **Automated Test Baseline (Latest Run)**:
  - Backend: 9/9 suites, 104/104 tests passed
  - Frontend: 16/16 files, 184/184 tests passed

### Pending / Future Work
1. **Email Notifications**: Send approval/rejection emails to students with next steps
2. **Mobile Optimization**: Stack two-column layouts for screens <768px wide
3. **Accessibility Testing**: Full WCAG AA compliance audit and fix
4. **Production Monitoring**: Add deployment dashboards/alerts for frontend and backend health

---

## Next Steps for Development

1. ~~**Create Interactive Prototype**: Add button interactions and form state management~~ ✅ Done
2. ~~**Implement Backend API**: Student submission endpoints, PO review queue API~~ ✅ Done
3. **Add Email Notifications**: Approval/rejection emails with next steps
4. **User Testing**: Test with actual students and PO staff
5. **Mobile Optimization**: Responsive design implementation
6. **Accessibility Testing**: WCAG compliance verification
7. **Production Observability**: Configure logging and alerting runbooks

---

## File Information

### Project Folder Structure

```
InternshipSystem_COMP4117/
├── backend/
│   ├── middleware/
│   │   └── upload.js         # Multer config (shared by routes)
│   ├── routes/
│   │   ├── auth.js           # POST /api/login
│   │   ├── submissions.js    # Submission CRUD, approval, per-file downloads
│   │   ├── contracts.js      # Phase 2 contract upload & listing
│   │   ├── exports.js        # Bulk PDF / CSV report exports
│   │   ├── admin.js          # Admin stats/import/email APIs
│   │   └── uploads.js        # Azure upload + download helper APIs
│   ├── uploads/              # Uploaded files (gitignored)
│   └── server.js             # Entry point — wires middleware + routes (~100 lines)
│
└── frontend/src/
    ├── views/                # Page-level Vue components (one per route)
    │   ├── Login.vue
    │   ├── StudentDashboard.vue
    │   ├── SubmissionForm.vue
    │   ├── ReviewSubmission.vue
    │   ├── PODashboard.vue
    │   ├── PODashboardPhase2.vue
    │   ├── POReviewDetails.vue
    │   ├── POReviewDetailsPhase2.vue
    │   ├── StudentPhase2Contract.vue
    │   └── AdminPanel.vue
    ├── components/           # Reusable sub-components (shared UI widgets)
    ├── services/             # API layer — all fetch() calls live here
    │   ├── auth.service.js
    │   ├── submissions.service.js
    │   └── contracts.service.js
    ├── store/
    │   └── auth.js           # Reactive auth state (role, isLoggedIn, login/logout)
    ├── config/
    │   └── api.js            # Base URL helpers
    ├── router.js             # Vue Router with auth guards
    ├── App.vue               # Root component + CSS design tokens
    └── main.js               # App entry point
```

- **Design Format**: Pencil (.pen file) — prototype wireframes
- **Frontend**: Vue.js 3 SPA (`src/views/` + `src/services/` + `src/store/`)
- **Backend**: Express.js modular REST API (`routes/`, `middleware/`)
- **Design System**: Custom CSS tokens (colors, spacing, radius) defined in `App.vue`
- **Total Screens**: 10 key screens across student, PO, and admin workflows (all implemented in Vue)
- **Last Verified Running**: 25 March 2026 — backend tests and frontend tests passing end-to-end

