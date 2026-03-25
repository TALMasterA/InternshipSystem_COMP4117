# Copilot Instructions for InternshipSystem_COMP4117

## Priority
- Keep backend and frontend behavior backward-compatible unless task explicitly requires change.
- Preserve role-based access controls: `student`, `po`, `admin`.
- Use `Phase1FormDB` as the database name in environment examples and setup docs.

## Backend Change Checklist
- If editing upload flows, keep Azure Blob as the required persistence path (no local fallback for new uploads).
- If editing submission schema/routes, keep PO/Admin review screens working for both Phase 1 and Phase 2.
- Add or update Jest tests in `backend/__tests__/routes/` for route-level behavior changes.

## Frontend Change Checklist
- Route guards in `frontend/src/router.js` are the source of truth for access control.
- Use `createApiUrl()` for all API calls and download links.
- Add or update Vitest tests under `frontend/src/__tests__/` when changing view behavior.

## Documentation Checklist
- Keep `README.md`, `backend/README.md`, `DEPLOYMENT.md`, and `DESIGN_SPECIFICATION.md` aligned when requirements change.
- Keep credential policy and database naming consistent across docs.
