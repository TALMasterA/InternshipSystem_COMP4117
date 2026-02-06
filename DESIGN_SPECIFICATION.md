# HSWB3005 Internship System - Design Specification

## Overview
This document describes the complete Pencil prototype for the HSWB3005 Summer Internship System, covering both Phase 1 (Pre-Internship Approval) and Phase 2 (Final Approval) workflows.

## Design System & Variables

### Color Palette
- **Primary**: `$color-primary` (#0066CC) - Main CTA, links, primary actions
- **Success**: `$color-success` (#16A34A) - Approved/passed validation states
- **Warning**: `$color-warning` (#EAB308) - Pending submissions, caution states
- **Error**: `$color-error` (#DC2626) - Rejected submissions, validation errors
- **Foreground**: `$color-foreground` (#1F2937) - Primary text
- **Foreground Secondary**: `$color-foreground-secondary` (#6B7280) - Secondary text, labels
- **Background**: `$color-background` (#FFFFFF) - Default background
- **Background Secondary**: `$color-background-secondary` (#F5F5F5) - Cards, form containers
- **Border**: `$color-border` (#E5E7EB) - Dividers, borders

### Spacing Scale
- `$spacing-xs`: 4px
- `$spacing-sm`: 8px
- `$spacing-md`: 16px
- `$spacing-lg`: 24px
- `$spacing-xl`: 32px

### Border Radius
- `$radius-sm`: 4px - Small elements
- `$radius-md`: 8px - Cards, input fields
- `$radius-lg`: 12px - Large containers, modals

---

## Screen Inventory

### 1. Login Screen (1024x768)
**Purpose**: User authentication and role selection\
**Key Components**:
- Centralized login card (400px width)
- Email and password input fields
- Primary "Sign In" button
- Role selection guidance text
- Branding: "Internship System" title with "HSWB3005 Summer Internship" subtitle

**User Flow**: Users enter credentials and select their role (Student or Programme Office)

---

### 2. Student Dashboard (1024x768)
**Purpose**: Display submission progress and status at a glance\
**Key Components**:
- Page header with student name and ID (John Doe - S1234567)
- Status card showing current step (e.g., "In Progress - Step 1 of 3")
- Form progress tracker with visual step indicators:
  - Step 1: ✓ Completed (green checkmark)
  - Step 2: 2 Current (blue circle indicator)
  - Step 3: 3 Pending (numbered indicator)

**User Flow**: Students see their progress and access the next form step

---

### 3. Internship Information Submission Form (900px variable height)
**Purpose**: Single-page form for students to submit complete internship information\
**Form Structure**: Three organized sections with clear visual separation

**Section 1: Student Details**
- Full Name (required) - Text input
- Student ID (required) - Text input
- Programme & Concentration (required) - Dropdown selector
  - HSWB Health and Social Wellness
  - HSWB Health Technology and Informatics

**Section 2: Internship Details**
- Organization Name (required) - Text input
- Position Title (required) - Text input
- Internship Duration (required) - Text input (e.g., "June - August 2024")
- Working Hours per Week (required) - Number input
- Organization Website (optional) - Text input
- Supervisor Name (Q9, required) - Text input
- Supervisor Email (required) - Email input
- Supervisor Phone (required) - Phone input
- Supporting Documents (Q10, optional) - File upload (drag-and-drop area with dashed border)

**Section 3: Internship Description & Declaration**
- Q11: Internship Description & Alignment with Programme (required) - Textarea (300-word limit)
  - Character counter: "0 / 300 characters"
  - Placeholder text for guidance
- Q12: Declaration Checkbox - "I confirm I have not yet started this internship and will only begin after receiving final approval from the Programme Office."
- Q13: Declaration Checkbox - "I understand that failure to comply with submission guidelines may result in no academic credit."

**Form Layout**:
- Page header with title and instructions
- Three clearly separated sections with gray backgrounds and rounded borders
- Each section has a bold title bar with bottom border separator
- Two-column layouts for related fields (Duration + Hours, Email + Phone)
- File upload with dashed border box
- Bottom action buttons: Reset | Submit (success green button)

**Validation**:
- All required fields marked with asterisk (*)
- Email format validation for supervisor email
- Phone format validation
- Character limit enforcement for description (300 words max)
- All declarations must be checked
- Student ID format validation
- Description cannot be empty

**User Flow**: Single-page submission reduces friction - students enter all information and submit once at the end

---

### 4. PO Review Dashboard (1200x768)
**Purpose**: Programme Office staff view submissions queue and make approval decisions\
**Key Components**:
- Page header: "Internship Submissions - Review Queue"
- User role indicator: "Programme Office"
- Filter controls: "All Submissions" dropdown button
- Table with columns:
  - Student (200px) - Student name
  - Organization / Position (fill container) - Org name and position
  - Status (120px) - Status badge (Pending = warning yellow, Approved = success green)
  - Action (100px) - "Review" button (primary blue)

**Sample Data Row**:
- John Doe | Tech Corp / Software Engineer | Pending | [Review Button]

**Table Layout**:
- Header row with gray background
- Data rows with bottom border separator
- Status shown as badge with rounded corners
- Each row 56px height for comfortable touch targets

**User Flow**: PO staff scan submissions and click Review to assess each one

---

### 7. PO Review Details (1000x900)
**Purpose**: Full review interface for PO to approve/reject submissions\
**Sections**:

**Header**:
- Title: "Review: John Doe - Tech Corp"
- Back link: "← Back to Queue"

**Validation Checklist** (card):
- ✓ Internship aligns with HSWB3005 objectives
- ✓ Sufficient detail for academic assessment
- ✓ Start date confirmed - not started yet

**Submission Information** (card):
- Display fields in two columns:
  - Student: John Doe (S1234567)
  - Organization: Tech Corp Ltd
  - Position: Software Engineer Intern
  - Duration: June - August 2024

**PO Feedback** (card):
- Label: "PO Feedback (if rejecting)"
- Textarea for rejection/revision feedback

**Decision Section**:
- Two action buttons at bottom:
  - Reject button (red outline)
  - Approve button (green filled)

**User Flow**: PO reviews validation checks, sees submission details, then decides to approve or reject

---

### 8. Approval Decision Screen (900x700)
**Purpose**: Confirmation screen after approval/rejection\
**Key Components**:
- Large success icon (circle with checkmark) in success color
- Title: "Decision Confirmed"
- Description: "Approval has been processed. The student will receive an email notification."
- Info card with primary blue background:
  - Next Step: "Phase 2: Final Approval - Student must submit signed agreement"
- "Back to Dashboard" button

**User Flow**: Confirmation of action with next steps guidance

---

## User Roles & Permissions

### Student Role
- **Access**: Forms (Steps 1-3), Dashboard, View submission status
- **Actions**: Submit new internship, Edit submission (if rejected), View approval status
- **Cannot**: Approve/reject submissions, View other students' submissions

### Programme Office Role
- **Access**: Review Dashboard, Review Details screen, Approval/Rejection
- **Actions**: View all submissions, Approve/reject, Send feedback, Export submissions
- **View All**: Student submissions in the queue with filtering

---

## Workflow States & Transitions

### Phase 1: Pre-Internship Approval
1. **Student Submits** → Fills 3-step form → Submission enters queue
2. **PO Review** → Reviews validation checklist → Approves or Rejects
3. **Student Notification** → Email sent with outcome
4. **If Rejected**: Student modifies form and resubmits
5. **If Approved**: Proceeds to Phase 2

### Phase 2: Final Approval
- Student submits signed agreement
- PO Director verifies and endorses
- Final confirmation sent to student

---

## Key Design Principles

1. **Progressive Disclosure**: Multi-step form reduces cognitive load
2. **Clear Status Indication**: Visual badges and progress trackers show state at a glance
3. **Validation Transparency**: PO checklist shows exact criteria being assessed
4. **Accessibility**: 
   - Clear labels and required field indicators
   - Proper color contrast for all text
   - Descriptive button labels
5. **Responsive Forms**: Two-column layouts adapt to content
6. **Error Guidance**: Character counters, format hints, validation messages

---

## Form Validation Rules

### Step 1 - Student Details
- Full Name: Required, 2-100 characters
- Student ID: Required, format S[7 digits]
- Programme: Required, selection from dropdown

### Step 2 - Internship Details
- Organization Name: Required, 2-255 characters
- Position Title: Required, 2-100 characters
- Duration: Required, date range format
- Hours per Week: Required, numeric 1-60
- Website: Optional, valid URL format if provided
- Supervisor Name: Required, 2-100 characters
- Supervisor Email: Required, valid email format
- Supervisor Phone: Required, valid phone format
- Documents: Optional, accepted formats (PDF, DOC, DOCX, JPG, PNG)

### Step 3 - Declaration
- Description: Required, max 300 words
- Both declarations: Must be checked (required)

---

## Responsive Considerations

**Current Design is Desktop-Focused** (1024px minimum width):
- Login: 1024x768 centered modal approach
- Student Forms: 800px width (centered on larger screens)
- Dashboards: Full-width responsive tables

**Future Mobile Consideration**:
- Stack two-column layouts vertically
- Full-width form inputs
- Reduce padding for touch targets on small screens
- Dropdown selectors become native selects on mobile

---

## Accessibility Checklist

- [ ] All form inputs have associated labels
- [ ] Required fields marked with asterisk (*)
- [ ] Color not the only indicator (using text + icons)
- [ ] Keyboard navigation support (all buttons accessible)
- [ ] Focus indicators on interactive elements
- [ ] Form validation errors highlighted with text
- [ ] Success messages announced to screen readers
- [ ] Sufficient color contrast (WCAG AA minimum)

---

## Next Steps for Development

1. **Create Interactive Prototype**: Add button interactions and form state management
2. **Implement Backend API**: Student submission endpoints, PO review queue API
3. **Add Email Notifications**: Approval/rejection emails with next steps
4. **Phase 2 Screens**: Agreement review, director endorsement screens
5. **User Testing**: Test with actual students and PO staff
6. **Mobile Optimization**: Responsive design implementation
7. **Accessibility Testing**: WCAG compliance verification

---

## File Information

- **Format**: Pencil (.pen file)
- **Design System**: Custom tokens for colors, spacing, radius
- **Total Screens**: 8 key screens across student and PO workflows
- **Component Design**: Uses flexbox layouts for responsive behavior
- **Design Tokens**: 20+ CSS-like variables for consistent theming

