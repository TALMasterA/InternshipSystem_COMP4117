# Team Todo List (2026-03-29)

> **Note:** Bugs marked with 🤖 were identified by AI analysis and should be verified by a team member before fixing.

By opus 4.5

---

## Assessment Requirements (from COMP4117 Assessment PDF)

Based on the course assessment requirements, the system must support the following workflows before department handover:

### Phase 1: Pre-Internship Application (Student → PO/Admin Review)
- ✅ Student submits internship information (Q1–Q13 from HSWB3005 template)
- ✅ Supporting document upload (Azure Blob storage)
- ✅ PO/Admin reviews, approves, or rejects submission
- ⚠️ Email notification to student on approval/rejection (partially implemented)

### Phase 2: Final Agreement Approval
- ✅ Student uploads signed agreement PDF
- ✅ PO/Admin reviews Phase 2 contract
- ✅ Export/reporting (CSV, PDF, ZIP)

### System Requirements
- ✅ Role-based access control (student, po, admin)
- ✅ Data persistence in MongoDB (Phase1FormDB)
- ✅ File storage in Azure Blob Storage
- ⚠️ Email notifications need SMTP configuration
- ⚠️ Authentication middleware needs server-side enforcement

---

## 🔴 CRITICAL BUGS (Fix Before Handover)

### BUG-001: 🤖 Missing Backend Authentication Middleware
**Severity:** CRITICAL  
**Location:** All backend routes (`backend/routes/*.js`)

**Description:**  
All backend API routes lack authentication/authorization middleware. Any user (even unauthenticated) can:
- Access `GET /api/submissions` (view all student data)
- Call `POST /api/submission/:id/approval` (approve/reject submissions)
- Call `DELETE /api/submission/:id` (delete records)
- Access admin endpoints `/api/admin/*`

**Files Affected:**
- `backend/routes/submissions.js`
- `backend/routes/admin.js`
- `backend/routes/contracts.js`
- `backend/routes/exports.js`
- `backend/routes/auth.js` (lines 91–142: user CRUD endpoints)
- `backend/routes/uploads.js`

**Fix Required:**
1. Create authentication middleware (`backend/middleware/auth.js`)
2. Create role-based authorization middleware
3. Apply to all protected routes
4. Add tests for unauthorized access attempts

**Status:** [ ] Not Started

---

### BUG-002: 🤖 Admin Routes Not Protected by Role Check
**Severity:** CRITICAL  
**Location:** `backend/routes/admin.js` (lines 32, 98, 129)

**Description:**  
Admin endpoints (`/api/admin/import-students`, `/api/admin/send-email`, `/api/admin/stats`) can be accessed by any user. The comment says "admin only" but no middleware enforces this.

**Fix Required:**
1. Add admin role verification middleware
2. Return 403 Forbidden for non-admin users

**Status:** [ ] Not Started

---

### BUG-003: 🤖 User Management Endpoints Not Protected
**Severity:** CRITICAL  
**Location:** `backend/routes/auth.js` (lines 91–178)

**Description:**  
User CRUD operations are exposed without authentication:
- `GET /api/users` – anyone can list all users
- `POST /api/users` – anyone can create users
- `DELETE /api/users/:id` – anyone can delete users
- `PATCH /api/users/:id` – anyone can modify users

**Status:** [ ] Not Started

---

## 🟠 HIGH PRIORITY BUGS

### BUG-004: 🤖 Missing Input Validation on JSON Parse
**Severity:** HIGH  
**Location:** `backend/routes/submissions.js` (line ~194)

**Description:**  
`JSON.parse(req.body.data)` is called without try-catch. Malformed JSON will crash the server.

**Fix Required:**
```javascript
let formData;
try {
  formData = JSON.parse(req.body.data);
} catch (e) {
  return res.status(400).json({ error: 'Invalid JSON in request body' });
}
```

**Status:** [ ] Not Started

---

### BUG-005: 🤖 Bulk Email Missing Rate Limiting
**Severity:** HIGH  
**Location:** `backend/routes/admin.js` (lines 98–125)

**Description:**  
The `/api/admin/send-email` endpoint has no rate limiting. Could be abused to spam users if endpoint is discovered.

**Fix Required:**
1. Add rate limiting middleware
2. Add email validation for the `to` field
3. Log all email send attempts

**Status:** [ ] Not Started

---

### BUG-006: 🤖 Contract Upload Ownership Not Verified
**Severity:** HIGH  
**Location:** `backend/routes/contracts.js` (lines 42–59)

**Description:**  
When uploading a Phase 2 contract, the `submissionId` is accepted without verifying:
1. The submission exists
2. The submission belongs to the current user

**Status:** [ ] Not Started

---

### BUG-007: Student Dashboard Fields Show Blank (Original P1 Issue)
**Severity:** HIGH  
**Location:** `frontend/src/views/StudentDashboard.vue` (line 77–78)

**Description:**  
Some fields appear blank for existing submissions:
- Programme, Start date, End date, Hours per week, Supervisor details

**Root Cause:**
- Legacy records have empty/default values
- No fallback display like "Not provided"

**Fix Required:**
1. Add fallback text: `{{ row.value || 'Not provided' }}`
2. Backend: Add data backfill script for legacy records
3. Add test for dashboard rendering with missing fields

**Status:** [ ] Not Started

---

## 🟡 MEDIUM PRIORITY BUGS

### BUG-008: 🤖 File Upload MIME Type Validation Insufficient
**Severity:** MEDIUM  
**Location:** `backend/middleware/upload.js` (lines 34–39)

**Description:**  
File upload only validates MIME type, which can be spoofed. Should also validate file extension.

**Status:** [ ] Not Started

---

### BUG-009: 🤖 CSV Export Injection Vulnerability
**Severity:** MEDIUM  
**Location:** `backend/routes/exports.js` (lines 48–66)

**Description:**  
CSV export doesn't properly escape user data. Formula injection possible (cells starting with `=`, `@`, `+`, `-` could execute in Excel).

**Fix Required:**
Quote all fields and prefix potential formulas with `'`.

**Status:** [ ] Not Started

---

### BUG-010: Phase 2 Template Download Environment-Dependent
**Severity:** MEDIUM  
**Location:** `backend/server.js` (line ~100)

**Description:**  
Template path uses relative path that breaks if run from different directory:
```javascript
const templatePath = path.join(__dirname, '../Appendix A Application form and agreement template_WH 2.docx');
```

**Status:** [ ] Not Started

---

### BUG-011: 🤖 Inconsistent Error Response Formats
**Severity:** MEDIUM  
**Location:** All backend routes

**Description:**  
Error responses use different formats across routes:
- Some: `{ error: string }`
- Some: `{ error: string, details: ... }`
- Some: `{ message: string }`

Should standardize to: `{ error: string, code?: string }`

**Status:** [ ] Not Started

---

### BUG-012: 🤖 Frontend Missing Loading States
**Severity:** MEDIUM  
**Location:** Multiple frontend views

**Description:**  
- Rapid button clicks can trigger multiple API calls
- `StudentDashboard.vue` line 163 doesn't check loading state
- Download buttons have no progress indication

**Files Affected:**
- `frontend/src/views/StudentDashboard.vue`
- `frontend/src/views/PODashboard.vue`
- `frontend/src/views/AdminPanel.vue`

**Status:** [ ] Not Started

---

### BUG-013: 🤖 Router Guard Bypass via SessionStorage Manipulation
**Severity:** MEDIUM  
**Location:** `frontend/src/router.js` (lines 104–106)

**Description:**  
Frontend route guards read role from sessionStorage. User could modify sessionStorage to change role, then access protected pages. Backend doesn't verify role on each request.

**Fix Required:**
Backend must verify user role on every protected request (relates to BUG-001).

**Status:** [ ] Not Started

---

### BUG-014: 🤖 External URL XSS Risk in POReviewDetails
**Severity:** MEDIUM  
**Location:** `frontend/src/views/POReviewDetails.vue` (line 59)

**Description:**  
```javascript
:href="'//' + submission.website"
```
If `website = "javascript:alert('xss')"`, this creates an XSS vector.

**Fix Required:**
Validate URL starts with `http://` or `https://`.

**Status:** [ ] Not Started

---

## 🟢 LOW PRIORITY BUGS

### BUG-015: 🤖 Missing Database Indexes
**Severity:** LOW  
**Location:** `backend/models/Submission.js`

**Description:**  
No index on `phase2Status` or compound index on `studentEmail + status`. May cause slow queries at scale.

**Status:** [ ] Not Started

---

### BUG-016: 🤖 Password Migration Error Not Fatal
**Severity:** LOW  
**Location:** `backend/routes/auth.js` (line 48)

**Description:**  
If password migration fails, server starts anyway with potentially broken auth. Should be a fatal error or have retry logic.

**Status:** [ ] Not Started

---

### BUG-017: 🤖 CORS Configuration Too Permissive for Localhost
**Severity:** LOW  
**Location:** `backend/server.js` (lines 38–57)

**Description:**  
Allows any localhost port, could allow unexpected local services to access API.

**Status:** [ ] Not Started

---

## 📋 REMAINING TASKS (Before Department Handover)

### TASK-001: Email Notification System
**Priority:** HIGH  
**Status:** Partially Implemented

**Description:**  
SMTP email sending is coded but requires configuration.

**Required:**
1. Set up SMTP environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`)
2. Test email delivery for:
   - Phase 1 approval/rejection
   - Phase 2 approval/rejection
3. Add email templates for each notification type

---

### TASK-002: Implement Backend Authentication Middleware
**Priority:** CRITICAL  
**Status:** Not Started

**Description:**  
Create proper authentication/authorization layer.

**Deliverables:**
1. `backend/middleware/auth.js` - JWT or session-based auth
2. Role-based access control middleware
3. Apply to all protected routes
4. Update API documentation

---

### TASK-003: Production Environment Testing
**Priority:** HIGH  
**Status:** Not Started

**Description:**  
Test full system flow on Azure deployment.

**Checklist:**
- [ ] Frontend deployment to Azure Static Web Apps
- [ ] Backend deployment to Azure Web Apps
- [ ] Cosmos DB connection verified
- [ ] Azure Blob storage working for uploads
- [ ] All API endpoints accessible

---

### TASK-004: User Acceptance Testing
**Priority:** HIGH  
**Status:** Not Started

**Description:**  
Test with actual users (students, PO staff).

**Test Scenarios:**
- [ ] Student submits Phase 1 application
- [ ] PO approves Phase 1
- [ ] Student submits Phase 2 agreement
- [ ] Admin reviews and exports data

---

### TASK-005: Documentation Update
**Priority:** MEDIUM  
**Status:** Partially Done

**Required Updates:**
- [ ] Update `DEPLOYMENT.md` with production deployment steps
- [ ] Add API documentation for all endpoints
- [ ] Update `README.md` with final test account info
- [ ] Create user guide for PO/Admin

---

### TASK-006: Data Backfill for Legacy Records
**Priority:** MEDIUM  
**Status:** Not Started

**Description:**  
Create script to populate missing fields in historical submission records.

**Script Requirements:**
1. Find submissions with empty programme/dates/supervisor fields
2. Optionally set default values or flag for manual review
3. Log all changes made

---

## 📊 Current Test Status

### Backend Tests
- **Suites:** 9/9 passed ✅
- **Tests:** 104/104 passed ✅

### Frontend Tests  
- **Files:** 16/16 passed ✅
- **Tests:** 184/184 passed ✅

**Note:** Tests pass but do not cover authentication/authorization (which is currently missing).

---

## 🔗 Reference Information

### Storage Architecture
- **Form Data:** MongoDB (`Phase1FormDB`)
- **Uploaded Files:** Azure Blob Storage (required for submissions)
- **Template Files:** Repository root (served by backend)

### Test Accounts
Test credentials are managed in the **team-shared spreadsheet** and are **not** committed to the repository.  
E2E tests load credentials from env vars (`TEST_STUDENT_EMAIL`, `TEST_PO_EMAIL`, `TEST_ADMIN_EMAIL`, etc.).

---

## 📝 Change Log

- **2026-03-29:** Converted to Team Todo List format. Added AI-identified bugs (BUG-001 to BUG-017). Added remaining tasks.
- **2026-03-25:** Original teammate issue brief created.
