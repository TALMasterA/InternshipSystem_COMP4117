---
name: internship-backend-change-skill
description: Safely implement backend route/model/upload changes for the internship system with tests and docs updates.
---

# Backend Change Skill

Use this skill when modifying files in `backend/`.

## Steps
1. Locate affected routes/models first (`backend/routes`, `backend/models`).
2. Confirm whether changes impact Phase 1, Phase 2, or both.
3. Preserve role behavior for `student`, `po`, and `admin`.
4. Keep upload flows resilient:
- use Azure Blob as the required storage path for submitted documents
- return explicit errors when Azure upload prerequisites are missing
5. Update tests in `backend/__tests__/routes` for changed endpoints.
6. Update backend docs (`backend/README.md`) when endpoint behavior changes.

## Do Not
- Hardcode production secrets.
- Remove existing endpoints without providing migration path.
- Break existing response shape unless explicitly requested.

## Mandatory Team Rules (Future Sessions)
1. After backend behavior changes, add or modify relevant automated tests.
2. After amendments, update related documentation in the same task.
3. Run backend and frontend tests before completion; fix failures or report blockers.
