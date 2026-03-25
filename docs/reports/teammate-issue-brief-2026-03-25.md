# Teammate Issue Brief (2026-03-25)

## Priority Summary

- P1: Student dashboard shows incomplete Phase 1 detail fields for some records.
- P2: Phase 2 template download can fail in local/dev due backend target mismatch.
- P2: Admin panel has reported functional gaps and needs focused bug-fix pass.

## Status Update (Latest Verification)

- Upload/download persistence policy is Azure-only for submitted documents.
- Route-level and view-level tests were extended and currently pass across backend/frontend suites.
- Phase 2 template download remains environment-dependent (local base URL/proxy setup) and should be validated after startup changes.

## Issue 1: Student Phase 1 Details Incomplete

### Symptoms

- In student dashboard summary, some fields appear blank for existing submissions:
  - Programme
  - Start date
  - End date
  - Hours per week
  - Supervisor details

### Technical Findings

- Student dashboard renders fields directly from submission payload in frontend view.
- Submission form includes these fields in current submit payload.
- Submission schema includes these fields.

### Likely Root Cause

- Historical/legacy records may have empty/default values.
- Dashboard currently does not provide fallback labeling for missing values.

### Fix Plan

1. Add explicit fallback display in student dashboard (for example: "Not provided").
2. Add one-time backfill script for legacy submission documents with missing fields.
3. Add a regression test case for dashboard rendering when fields are missing.

### Candidate Owners

- Frontend owner: fallback display + tests.
- Backend owner: data backfill script and validation for update paths.

## Issue 2: Phase 2 Template Download Not Working (Eligible Users)

### Symptoms

- User can open Phase 2 page but template download may fail.

### Technical Findings

- Frontend download URL points to templates endpoint.
- Backend serves template file from repo-root path.
- Failures are commonly caused by frontend calling wrong backend port/origin in local runs.

### Fix Plan

1. Standardize local startup to one backend port and one frontend port.
2. Keep API base URL aligned using local env and proxy setup.
3. Add an automated endpoint check for template route in backend route tests.

### Candidate Owners

- DevOps/setup owner: startup script and port normalization.
- Backend owner: route-level test for template endpoint.

## Issue 3: Admin Panel Needs Fixes

### Symptoms

- User reported admin panel behavior gaps (details not fully enumerated yet).

### Fix Plan

1. Reproduce each admin issue and create sub-issues by tab:
   - stats
   - edit mode
   - import users
   - email notifications
   - account management
2. Add/extend frontend tests for impacted admin panel behaviors.
3. Add route-level backend tests if API behavior needs changes.

### Candidate Owners

- Frontend owner: UI behavior and test updates.
- Backend owner: API consistency and route tests.

## Storage and Teacher Access Verification Notes

- Submission form data is persisted in MongoDB submission documents.
- Uploaded file binary is not stored in MongoDB; MongoDB stores file references/metadata.
- Actual file content for current submission flows is stored in Azure Blob Storage.
- Local-disk file references are treated as legacy and are not used for current uploads.

### Cross-device teacher visibility

- Reliable cross-device view/download requires Azure Blob storage (or equivalent shared persistent storage).
- Azure-only storage in current flow addresses this reliability requirement.

## Suggested Immediate Work Split

1. Frontend: dashboard fallback labels + admin-panel bug reproduction matrix.
2. Backend: template endpoint test + submission-field backfill utility.
3. DevOps: enforce single local startup profile and port contract.
