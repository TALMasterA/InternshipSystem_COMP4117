---
name: internship-frontend-change-skill
description: Implement frontend changes in Vue views/services/router while keeping role guards and API integration stable.
---

# Frontend Change Skill

Use this skill when editing files in `frontend/src/`.

## Steps
1. Verify route-level access rules in `frontend/src/router.js`.
2. Use `createApiUrl()` for all API calls and download links.
3. Keep role behavior aligned:
- student: student routes only
- po/admin: PO routes
- admin: admin panel route
4. If changing file display/download behavior, verify both Phase 1 and Phase 2 review pages (`POReviewDetails.vue` and `POReviewDetailsPhase2.vue`).
5. Update or add tests in `frontend/src/__tests__/views` and services tests as needed.

## Do Not
- Use hardcoded backend host URLs.
- Bypass auth store guard assumptions.
- Change route paths without updating tests and docs.

## Mandatory Team Rules (Future Sessions)
1. After frontend behavior changes, add or modify relevant automated tests.
2. After amendments, update related documentation in the same task.
3. Run backend and frontend tests before completion; fix failures or report blockers.
