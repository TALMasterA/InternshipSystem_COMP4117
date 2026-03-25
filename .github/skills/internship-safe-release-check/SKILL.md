---
name: internship-safe-release-check
description: Run a final safety gate before deployment: tests, docs consistency, and config sanity checks.
---

# Safe Release Check Skill

Run this before merge/deployment.

## Mandatory Rules (Apply To Future Sessions And Teammates)
1. If features/functions changed, add or modify relevant tests.
2. After amendments, update related documentation.
3. Run all tests before completion, and fix test failures if any.

## Checklist
1. Run backend tests: `cd backend && npm test`.
2. Run frontend tests: `cd frontend && npm test`.
3. Confirm `.env.example` uses `Phase1FormDB`.
4. Confirm `.gitignore` excludes env files and local upload artifacts.
5. Confirm active frontend deploy workflow is `.github/workflows/azure-static-web-apps-purple-flower-01be3eb00.yml`.
6. Confirm upload/download docs and behavior remain Azure-only for new submissions.
7. Confirm docs are aligned:
- `README.md`
- `backend/README.md`
- `DEPLOYMENT.md`
- `DESIGN_SPECIFICATION.md`
8. Confirm upload endpoints are usable from PO/Admin review screens.

## Output
Provide a short pass/fail summary with any blockers.
