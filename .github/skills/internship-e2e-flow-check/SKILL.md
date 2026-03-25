---
name: internship-e2e-flow-check
description: Validate complete role-based flows (login, student submission, PO/admin review) with minimal manual steps.
---

# E2E Flow Check Skill

Use this skill for end-to-end verification after functional changes.

## Validate Flows
1. Login flow:
- student account
- po account
- admin account
2. Student flow:
- submit Phase 1 form
- upload supporting document
- submit Phase 2 agreement
3. PO/Admin flow:
- view student submissions
- open uploaded files
- approve/reject Phase 1 and Phase 2
- verify Phase 2 detail review page behavior (`/po-review-details-phase2/:id`)
4. Admin flow:
- access admin panel
- edit user/submission records

## Evidence
Capture test command outputs and key API responses for each flow.
