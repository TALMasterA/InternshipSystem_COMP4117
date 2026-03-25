# E2E Checklist Evidence

Date: 2026-03-25

## Scope

This checklist covers the complete flow requested:

1. Student submits Phase 1 application with required content.
2. Student uploads supporting materials.
3. PO/Admin can review submission and access attached files.
4. Student uploads Phase 2 signed contract.
5. PO/Admin can review Phase 2 contract status.
6. Export/reporting remains stable.

## Automated Evidence Collected

### Backend test evidence

Command:
- `backend`: `npm test`

Result:
- 9/9 test suites passed
- 104/104 tests passed

Key route coverage already passing includes:
- Submission routes (create/list/review/download/export)
- ZIP/PDF export behavior
- Admin and auth route behavior
- Upload routes (`/api/upload`, `/api/download/:blobName`)

### Frontend test evidence

Command:
- `frontend`: `npm test`

Result:
- 16/16 test files passed
- 184/184 tests passed

Key view coverage includes:
- `StudentDashboard` (status rendering, submission states)
- `SubmissionForm` (required validation, submit success/error)
- `StudentPhase2Contract` (PDF validation and submit flow)
- `PODashboard` and `PODashboardPhase2` (review queues)
- `POReviewDetails` / `ReviewSubmission` (review interaction)
- `POReviewDetailsPhase2` (phase 2 review details + decision flow)
- `AdminPanel` (stats/edit/import/email/user management surfaces)

## Test updates in this run

1. Added route-level backend tests for upload and SAS download behavior.
2. Added frontend tests for `POReviewDetailsPhase2` to cover phase 2 review behaviors.
3. Stabilized a brittle `POReviewDetails` download-link assertion using `createApiUrl()`.

## Conclusion

Current automated evidence supports that submitted materials are persisted and remain accessible through teacher-facing (PO/Admin) review paths, and both backend and frontend flows are passing in test coverage.
