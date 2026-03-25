# HTML Prototypes

These are the **UI model files** for the Internship Management System (COMP4117 / HSWB3005).  
They serve as the design reference for AI-assisted code generation of the real Vue components.

## Folder Structure

```
prototypes/
├── auth/
│   └── login.html                    # Login page (all roles)
├── student/
│   ├── student_dashboard.html        # Student home — status + 3-step progress
│   ├── submission-form.html          # Phase 1 — internship application form
│   └── student-phase2-contract.html  # Phase 2 — signed agreement upload
└── po/
    ├── po-dashboard-phase1.html      # PO review queue (Phase 1)
    ├── po-dashboard-phase2.html      # PO review queue (Phase 2)
    └── po-review-details.html        # PO — individual submission detail & approve/reject
```

## User Roles & Flows

| Role | Entry point | Flow |
|------|------------|------|
| Student | `login.html` | dashboard → submission-form → student-phase2-contract |
| Programme Officer (PO) | `login.html` | po-dashboard-phase1 → po-review-details → po-dashboard-phase2 |
| Admin | `login.html` | (admin panel exists in Vue app; dedicated HTML prototype not included) |

## How to Use as AI Agent Reference

When prompting an AI agent to implement or improve a Vue component, reference the matching HTML file:

> "Refer to `prototypes/student/submission-form.html` as the UI model.
>  Implement the equivalent logic in `frontend/src/views/SubmissionForm.vue`,
>  using the existing API service at `frontend/src/services/submissions.service.js`."

The corresponding Vue components live in `frontend/src/views/`.

Note: `POReviewDetailsPhase2.vue` is implemented in the frontend and reuses the same design language as the Phase 1 review prototype.
