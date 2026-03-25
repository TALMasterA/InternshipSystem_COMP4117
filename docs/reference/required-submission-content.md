# Required Submission Content Reference

This reference is derived from the provided templates:
- `HSWB3005_Summer_Internship_Information_Submission.docx`
- `Appendix A Application form and agreement template_WH 2.docx`

## Phase 1 (Application) Required Content

From the HSWB3005 information-submission template, required student submission items are:

1. Q1 Full Name
2. Q2 Student ID
3. Q3 Programme and concentration
4. Q4 Organization name
5. Q5 Organization website
6. Q6 Position title
7. Q7 Internship duration
8. Q8 Working hours per week
9. Q9 Supervisor information (name, email, phone)
10. Q10 Supporting documents (for example, job advertisement)
11. Q11 Internship description and programme alignment (max 300 words)
12. Q12 Declaration: internship not started before approval
13. Q13 Declaration: understands submission-guideline compliance requirement

## Phase 2 (Agreement/Contract) Required Content

From Appendix A agreement template and current Phase 2 flow:

1. Student and placement identifiers (student name/ID, programme, course context)
2. Placement organization and contact details
3. Placement period and working arrangement details
4. Signed agreement by relevant parties (University, Placement Organization, Student)
5. Uploaded signed contract document (PDF) via Phase 2 submission

## System Mapping (Current Implementation)

- Phase 1 UI collects all Q1-Q13 fields in `frontend/src/views/SubmissionForm.vue`.
- Supporting documents are uploaded to Azure Blob and linked via submission metadata.
- Phase 2 UI uploads signed agreement PDFs in `frontend/src/views/StudentPhase2Contract.vue`.
- PO/Admin review pages retrieve and display submission records and downloadable file links (generated with `createApiUrl()`).

## Note on File Locations

The backend currently serves the Appendix A template from repository root (`backend/server.js`), so those template files are intentionally kept at root to avoid breaking downloads.
