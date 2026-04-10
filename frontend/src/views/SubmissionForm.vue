<template>
  <div class="po-page">
    <!-- Top Navigation Bar -->
    <nav class="top-nav">
      <div class="top-nav-inner">
        <div class="nav-brand">
          <img :src="logoUrl" alt="HKBU" class="nav-logo" />
          <span class="nav-title">Health & Social Well-Being Internship</span>
        </div>
        <div class="nav-actions">
          <span class="nav-link" @click="$router.push('/student-dashboard')">
            <svg class="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Dashboard
          </span>
        </div>
      </div>
    </nav>

    <div class="dashboard-container">

    <!-- ===== SUCCESS STATE ===== -->
    <div v-if="submitSuccess" class="success-card">
      <div class="success-icon-circle">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h2 class="success-heading">Application Submitted!</h2>
      <p class="success-text">Your internship application has been received and is under review. The Programme Office will notify you of the outcome.</p>
      <button class="btn-submit" style="width: auto; padding: 10px 28px;" @click="$router.push('/student-dashboard')">Go to My Dashboard</button>
    </div>

    <!-- ===== FORM CONTENT ===== -->
    <template v-if="!submitSuccess">

    <!-- Page heading -->
    <div class="page-heading">
      <h1 class="page-title">Information Submission</h1>
      <p class="page-subtitle">HSWB3005 Summer Internship - Complete all required fields below</p>
    </div>

    <!-- Resubmission Banner -->
    <div v-if="isResubmission" class="resubmission-banner">
      <svg class="resubmission-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
      <div>
        <div class="resubmission-title">Resubmission Mode</div>
        <div class="resubmission-text">You are submitting a new application. Your previous rejected submission will be kept for records. Please review and update the information below.</div>
      </div>
    </div>

    <!-- Section 1: Student Details -->
    <div class="section-card">
      <div class="section-card-header">
        <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        <h2 class="section-card-title">Student Details</h2>
      </div>
      <div class="form-section">
        <div>
          <div class="input-label">Full Name *</div>
          <input type="text" :class="['input-field', errors.fullName ? 'input-error' : '']" v-model="formData.fullName" @blur="touch('fullName')" />
          <div v-if="errors.fullName" class="field-error">{{ errors.fullName }}</div>
        </div>
        <div>
          <div class="input-label">Student ID *</div>
          <input type="text" :class="['input-field', errors.studentId ? 'input-error' : '']" v-model="formData.studentId" @blur="touch('studentId')" />
          <div v-if="errors.studentId" class="field-error">{{ errors.studentId }}</div>
        </div>
        <div>
          <div class="input-label">Programme & Concentration *</div>
          <select :class="['input-field', errors.programme ? 'input-error' : '']" v-model="formData.programme" @change="touch('programme')">
            <option value="">Select Programme...</option>
            <option value="bsc-computing">HSWB Health and Social Wellness</option>
            <option value="bsc-data-science">HSWB Health Technology and Informatics</option>
          </select>
          <div v-if="errors.programme" class="field-error">{{ errors.programme }}</div>
        </div>
      </div>
    </div>

    <!-- Section 2: Internship Details -->
    <div class="section-card">
      <div class="section-card-header">
        <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>
        <h2 class="section-card-title">Internship Details</h2>
      </div>
      <div class="form-section">
        <div>
          <div class="input-label">Organization Name *</div>
          <input type="text" :class="['input-field', errors.organizationName ? 'input-error' : '']" v-model="formData.organizationName" @blur="touch('organizationName')" />
          <div v-if="errors.organizationName" class="field-error">{{ errors.organizationName }}</div>
        </div>
        <div>
          <div class="input-label">Position Title *</div>
          <input type="text" :class="['input-field', errors.positionTitle ? 'input-error' : '']" v-model="formData.positionTitle" @blur="touch('positionTitle')" />
          <div v-if="errors.positionTitle" class="field-error">{{ errors.positionTitle }}</div>
        </div>

        <div class="form-row">
          <div class="form-col">
            <div class="input-label">Internship Duration (Text) *</div>
            <input
              type="text"
              :class="['input-field', errors.duration ? 'input-error' : '']"
              v-model="formData.duration"
              placeholder="e.g. 3 months"
              @blur="touch('duration')"
            />
            <div v-if="errors.duration" class="field-error">{{ errors.duration }}</div>
          </div>
          <div class="form-col">
            <div class="input-label">Hours per Week *</div>
            <input
              type="number"
              min="1"
              max="80"
              :class="['input-field', errors.hoursPerWeek ? 'input-error' : '']"
              v-model="formData.hoursPerWeek"
              @blur="touch('hoursPerWeek')"
            />
            <div v-if="errors.hoursPerWeek" class="field-error">{{ errors.hoursPerWeek }}</div>
          </div>
        </div>

        <div class="form-row">
          <div class="form-col">
            <div class="input-label">Start Date *</div>
            <input
              type="date"
              :class="['input-field', errors.startDate ? 'input-error' : '']"
              v-model="formData.startDate"
              @blur="touch('startDate')"
            />
            <div v-if="errors.startDate" class="field-error">{{ errors.startDate }}</div>
          </div>
          <div class="form-col">
            <div class="input-label">End Date *</div>
            <input
              type="date"
              :class="['input-field', errors.endDate ? 'input-error' : '']"
              v-model="formData.endDate"
              @blur="touch('endDate')"
            />
            <div v-if="errors.endDate" class="field-error">{{ errors.endDate }}</div>
          </div>
        </div>

        <div>
          <div class="input-label">Organization Website</div>
          <input type="url" :class="['input-field', errors.website ? 'input-error' : '']" v-model="formData.website" @blur="touch('website')" />
          <div v-if="errors.website" class="field-error">{{ errors.website }}</div>
        </div>
        <div>
          <div class="input-label">Supervisor Name (Q9) *</div>
          <input type="text" :class="['input-field', errors.supervisorName ? 'input-error' : '']" v-model="formData.supervisorName" @blur="touch('supervisorName')" />
          <div v-if="errors.supervisorName" class="field-error">{{ errors.supervisorName }}</div>
        </div>

        <div class="form-row">
          <div class="form-col">
            <div class="input-label">Supervisor Email *</div>
            <input type="email" :class="['input-field', errors.supervisorEmail ? 'input-error' : '']" v-model="formData.supervisorEmail" @blur="touch('supervisorEmail')" />
            <div v-if="errors.supervisorEmail" class="field-error">{{ errors.supervisorEmail }}</div>
          </div>
          <div class="form-col">
            <div class="input-label">Supervisor Phone *</div>
            <input type="tel" :class="['input-field', errors.supervisorPhone ? 'input-error' : '']" v-model="formData.supervisorPhone" @blur="touch('supervisorPhone')" />
            <div v-if="errors.supervisorPhone" class="field-error">{{ errors.supervisorPhone }}</div>
          </div>
        </div>

        <div>
          <div class="input-label">
            Supporting Documents (Q10) - e.g., Job Advertisement
          </div>
          <div class="upload-box" @click="triggerFileInput">
            <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            {{
              uploadedFile
                ? `File: ${uploadedFile.name}`
                : "Click to upload document"
            }}
          </div>
          <input
            ref="fileInput"
            type="file"
            style="display: none"
            @change="handleFileSelect"
          />
        </div>
      </div>
    </div>

    <!-- Section 3: Description & Declaration -->
    <div class="section-card">
      <div class="section-card-header">
        <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        <h2 class="section-card-title">Internship Description & Declaration</h2>
      </div>
      <div class="form-section">
        <div>
          <div class="input-label">
            Q11: Internship Description & Alignment with Programme (Max 300 words)
            *
          </div>
          <textarea
            :class="['input-field', errors.description ? 'input-error' : '']"
            v-model="formData.description"
            @input="updateCharCount"
            @blur="touch('description')"
          >
          </textarea>
          <div class="char-count-row">
            <div v-if="errors.description" class="field-error" style="margin: 0">{{ errors.description }}</div>
            <div class="char-count">
              {{ charCount }} / 300 characters
            </div>
          </div>
        </div>

        <div class="declaration-heading">
          Declarations & Confirmations
        </div>

        <div>
          <label class="checkbox-row">
            <input type="checkbox" class="checkbox-input" v-model="formData.confirmNotStarted" />
            <span class="checkbox-label-text">
              Q12: I confirm that I have not yet started this internship and will only begin after receiving final approval from the Programme Office. (1)
            </span>
          </label>
          <div v-if="errors.confirmNotStarted" class="field-error">{{ errors.confirmNotStarted }}</div>
        </div>

        <div>
          <label class="checkbox-row">
            <input type="checkbox" class="checkbox-input" v-model="formData.confirmCompliance" />
            <span class="checkbox-label-text">
              Q13: I understand that failure to comply with submission guidelines may result in no academic credit. (1)
            </span>
          </label>
          <div v-if="errors.confirmCompliance" class="field-error">{{ errors.confirmCompliance }}</div>
        </div>
      </div>
    </div>

    <!-- Summary Error -->
    <div v-if="errorMessage" class="error-banner">
      <svg class="error-banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      {{ errorMessage }}
    </div>

    <div class="action-container">
      <button class="btn-reset" @click="resetForm">Reset</button>
      <button class="btn-submit" @click="submitForm" :disabled="isSubmitting">
        {{ isSubmitting ? "Submitting..." : "Submit" }}
      </button>
    </div>
    </template><!-- end form content -->
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { authStore } from "@/store/auth.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d\s\+\-\(\)]{6,20}$/;

export default {
  name: "SubmissionForm",
  data() {
    return {
      logoUrl: '/hkbu-logo.png',
      formData: {
        fullName: "",
        studentId: "",
        programme: "",
        organizationName: "",
        positionTitle: "",
        duration: "",
        startDate: "",
        endDate: "",
        hoursPerWeek: "",
        website: "",
        supervisorName: "",
        supervisorEmail: "",
        supervisorPhone: "",
        description: "",
        confirmNotStarted: false,
        confirmCompliance: false,
      },
      errors: {},
      uploadedFile: null,
      charCount: 0,
      errorMessage: "",
      isSubmitting: false,
      submitSuccess: false,
      isResubmission: false,
      previousSubmissionId: null,
    };
  },
  async created() {
    // Check if this is a resubmission
    if (this.$route.query.resubmit === 'true' && this.$route.query.previousId) {
      this.isResubmission = true;
      this.previousSubmissionId = this.$route.query.previousId;
      await this.loadPreviousSubmission();
    }
  },
  methods: {
    async loadPreviousSubmission() {
      try {
        const res = await fetch(createApiUrl(`/api/submission/${this.previousSubmissionId}`));
        if (res.ok) {
          const data = await res.json();
          // Pre-fill form with previous data
          this.formData = {
            fullName: data.studentName || '',
            studentId: data.studentId || '',
            programme: data.programme || '',
            organizationName: data.organization || '',
            positionTitle: data.position || '',
            duration: data.duration || '',
            startDate: data.startDate || '',
            endDate: data.endDate || '',
            hoursPerWeek: data.hoursPerWeek || '',
            website: data.website || '',
            supervisorName: data.supervisorName || '',
            supervisorEmail: data.supervisorEmail || '',
            supervisorPhone: data.supervisorPhone || '',
            description: data.description || '',
            confirmNotStarted: false,
            confirmCompliance: false,
          };
          this.charCount = this.formData.description.length;
        }
      } catch (err) {
        console.error('Failed to load previous submission:', err);
      }
    },
    updateCharCount() {
      this.charCount = this.formData.description.length;
      if (this.charCount > 300) {
        this.formData.description = this.formData.description.substring(0, 300);
      }
    },
    triggerFileInput() {
      this.$refs.fileInput.click();
    },
    handleFileSelect(event) {
      const files = event.target.files;
      if (files.length > 0) {
        this.uploadedFile = files[0];
      }
    },
    /** Validate a single field on blur. */
    touch(field) {
      const errs = {};
      this._checkField(field, errs);
      this.$set ? this.$set(this.errors, field, errs[field] || '') : (this.errors[field] = errs[field] || '');
    },
    _checkField(field, errs) {
      const f = this.formData;
      switch (field) {
        case 'fullName':         if (!f.fullName.trim())         errs.fullName         = 'Full name is required.'; break;
        case 'studentId':        if (!f.studentId.trim())        errs.studentId        = 'Student ID is required.'; break;
        case 'programme':        if (!f.programme)               errs.programme        = 'Please select a programme.'; break;
        case 'organizationName': if (!f.organizationName.trim()) errs.organizationName = 'Organization name is required.'; break;
        case 'positionTitle':    if (!f.positionTitle.trim())    errs.positionTitle    = 'Position title is required.'; break;
        case 'duration':         if (!f.duration.trim())         errs.duration         = 'Duration is required.'; break;
        case 'startDate':
          if (!f.startDate)   errs.startDate = 'Start date is required.';
          else {
            const start = new Date(f.startDate);
            const today = new Date();
            today.setHours(0,0,0,0);
            if (start < today) errs.startDate = 'Start date cannot be in the past.';
          }
          break;
        case 'endDate':
          if (!f.endDate)   errs.endDate = 'End date is required.';
          else if (f.startDate && new Date(f.endDate) <= new Date(f.startDate))
            errs.endDate = 'End date must be after start date.';
          break;
        case 'hoursPerWeek':
          if (!String(f.hoursPerWeek).trim())             errs.hoursPerWeek = 'Hours per week is required.';
          else if (isNaN(f.hoursPerWeek) || Number(f.hoursPerWeek) <= 0 || Number(f.hoursPerWeek) > 80)
                                                          errs.hoursPerWeek = 'Enter a valid number between 1 and 80.';
          break;
        case 'supervisorName':   if (!f.supervisorName.trim())   errs.supervisorName   = 'Supervisor name is required.'; break;
        case 'supervisorEmail':
          if (!f.supervisorEmail.trim())   errs.supervisorEmail = 'Supervisor email is required.';
          else if (!EMAIL_RE.test(f.supervisorEmail.trim())) errs.supervisorEmail = 'Enter a valid email address.';
          break;
        case 'supervisorPhone':
          if (!f.supervisorPhone.trim())  errs.supervisorPhone = 'Supervisor phone is required.';
          else if (!PHONE_RE.test(f.supervisorPhone.trim())) errs.supervisorPhone = 'Enter a valid phone number.';
          break;
        case 'website':
          if (f.website && !/^https?:\/\//i.test(f.website.trim())) errs.website = 'Website must start with http:// or https://';
          break;
        case 'description':      if (!f.description.trim())      errs.description      = 'Description is required.'; break;
        case 'confirmNotStarted': if (!f.confirmNotStarted) errs.confirmNotStarted = 'You must confirm you have not started the internship.'; break;
        case 'confirmCompliance': if (!f.confirmCompliance) errs.confirmCompliance = 'You must confirm compliance with submission guidelines.'; break;
      }
    },
    validateForm() {
      this.errorMessage = "";
      const errs = {};
      const fields = ['fullName','studentId','programme','organizationName','positionTitle',
                      'duration','startDate','endDate','hoursPerWeek','supervisorName','supervisorEmail','supervisorPhone',
                      'website','description','confirmNotStarted','confirmCompliance'];
      fields.forEach((f) => this._checkField(f, errs));
      this.errors = errs;

      if (Object.keys(errs).length > 0) {
        this.errorMessage = 'Please fix the errors highlighted above before submitting.';
        // Scroll to first error
        this.$nextTick(() => {
          const el = document.querySelector('.input-error, .field-error');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        return false;
      }
      return true;
    },
    resetForm() {
      this.formData = {
        fullName: "",
        studentId: "",
        programme: "",
        organizationName: "",
        positionTitle: "",
        duration: "",
        startDate: "",
        endDate: "",
        hoursPerWeek: "",
        website: "",
        supervisorName: "",
        supervisorEmail: "",
        supervisorPhone: "",
        description: "",
        confirmNotStarted: false,
        confirmCompliance: false,
      };
      this.errors = {};
      this.uploadedFile = null;
      this.charCount = 0;
      this.errorMessage = "";
    },
    async submitForm() {
      if (!this.validateForm()) {
        return;
      }

      this.isSubmitting = true;

      try {
        // Include the logged-in student's email so the dashboard can find this submission
        const payload = { 
          ...this.formData, 
          studentEmail: authStore.email || '',
          isResubmission: this.isResubmission,
          previousSubmissionId: this.previousSubmissionId
        };
        const formDataToSend = new FormData();
        formDataToSend.append("data", JSON.stringify(payload));
        if (this.uploadedFile) {
          formDataToSend.append("file", this.uploadedFile);
        }

        const response = await fetch(
          createApiUrl("/api/submit-internship-form"),
          {
            method: "POST",
            body: formDataToSend,
          },
        );

        if (response.ok) {
          this.submitSuccess = true;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const errData = await response.json().catch(() => ({}));
          this.errorMessage = errData.error || "Failed to submit form. Please try again.";
        }
      } catch (error) {
        this.errorMessage = "Network error. Please try again.";
        console.error(error);
      } finally {
        this.isSubmitting = false;
      }
    },
    downloadAsPDF() {
      // Build printable HTML
      const html = `
                <html>
                <head>
                    <meta charset="utf-8" />
                    <title>Submission PDF</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
                        h1 { font-size: 20px; margin-bottom: 8px; }
                        .section { margin-bottom: 12px; }
                        .label { font-weight: 600; }
                        .value { margin-left: 8px; }
                        .declaration { margin-top: 8px; }
                    </style>
                </head>
                <body>
                    <h1>Information Submission</h1>
                    <div class="section"><span class="label">Full Name:</span><span class="value">${this.escapeHtml(this.formData.fullName)}</span></div>
                    <div class="section"><span class="label">Student ID:</span><span class="value">${this.escapeHtml(this.formData.studentId)}</span></div>
                    <div class="section"><span class="label">Programme:</span><span class="value">${this.escapeHtml(this.formData.programme)}</span></div>
                    <div class="section"><span class="label">Organization:</span><span class="value">${this.escapeHtml(this.formData.organizationName)}</span></div>
                    <div class="section"><span class="label">Position:</span><span class="value">${this.escapeHtml(this.formData.positionTitle)}</span></div>
                    <div class="section"><span class="label">Duration:</span><span class="value">${this.escapeHtml(this.formData.duration)}</span></div>
                    <div class="section"><span class="label">Hours/Week:</span><span class="value">${this.escapeHtml(String(this.formData.hoursPerWeek))}</span></div>
                    <div class="section"><span class="label">Website:</span><span class="value">${this.escapeHtml(this.formData.website)}</span></div>
                    <div class="section"><span class="label">Supervisor:</span><span class="value">${this.escapeHtml(this.formData.supervisorName)} (${this.escapeHtml(this.formData.supervisorEmail)}, ${this.escapeHtml(this.formData.supervisorPhone)})</span></div>
                    <div class="section"><span class="label">Uploaded File:</span><span class="value">${this.uploadedFile ? this.escapeHtml(this.uploadedFile.name) : "None"}</span></div>
                    <div class="section"><span class="label">Description:</span><div class="value">${this.escapeHtml(this.formData.description).replace(/\n/g, "<br/>")}</div></div>
                    <div class="section declaration"><div><span class="label">Confirmed Not Started:</span> ${this.formData.confirmNotStarted ? "Yes" : "No"}</div><div><span class="label">Confirmed Compliance:</span> ${this.formData.confirmCompliance ? "Yes" : "No"}</div></div>
                </body>
                </html>
            `;

      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        alert(
          "Unable to open print window. Please allow popups for this site.",
        );
        return;
      }
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      // Give the new window a moment to render
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 500);
    },
    escapeHtml(str) {
      if (!str && str !== 0) return "";
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    },
  },
};
</script>

<style scoped>
.po-page {
  min-height: 100vh;
  background-color: #f0f2f5;
}

/* ── Top Navigation ─────────────────────────────────────── */
.top-nav {
  background: #fff;
  border-bottom: 1px solid #e0e0e0;
  position: sticky;
  top: 0;
  z-index: 100;
}
.top-nav-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
.nav-logo {
  height: 32px;
  width: auto;
  object-fit: contain;
}
.nav-title {
  font-size: 17px;
  font-weight: 700;
  color: #1a1a1a;
  letter-spacing: -0.02em;
}
.nav-actions {
  display: flex;
  align-items: center;
  gap: 18px;
}
.nav-link {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #555;
  cursor: pointer;
  transition: color 0.15s;
}
.nav-link:hover {
  color: #0066cc;
}
.nav-link-icon {
  width: 16px;
  height: 16px;
}

/* ── Dashboard Container ────────────────────────────────── */
.dashboard-container {
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 24px 48px;
}

/* ── Page Heading ───────────────────────────────────────── */
.page-heading {
  margin-bottom: 24px;
}
.page-title {
  font-size: 22px;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0;
}
.page-subtitle {
  font-size: 14px;
  color: #666;
  margin: 6px 0 0;
}

/* ── Section Card ───────────────────────────────────────── */
.section-card {
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  padding: 24px;
  margin-bottom: 20px;
}
.section-card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid #e8e8e8;
}
.section-icon {
  width: 20px;
  height: 20px;
  color: #0066cc;
  flex-shrink: 0;
}
.section-card-title {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

/* ── Form Section ───────────────────────────────────────── */
.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-row {
  display: flex;
  gap: 16px;
}
.form-col {
  flex: 1;
}

/* ── Input Fields ───────────────────────────────────────── */
.input-label {
  color: #333;
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 6px;
}
.input-field {
  width: 100%;
  height: 40px;
  background-color: #fff;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  padding: 0 12px;
  box-sizing: border-box;
  font-family: "Inter", sans-serif;
  font-size: 14px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.input-field:focus {
  outline: none;
  border-color: #0066cc;
  box-shadow: 0 0 0 3px rgba(0,102,204,0.1);
}
select.input-field {
  cursor: pointer;
}
textarea.input-field {
  height: 120px;
  padding: 12px;
  resize: vertical;
}

.input-error {
  border-color: #d32f2f !important;
  background-color: #fff8f8;
}
.field-error {
  color: #d32f2f;
  font-size: 11px;
  margin-top: 4px;
}

/* ── Char Count ─────────────────────────────────────────── */
.char-count-row {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
}
.char-count {
  font-size: 11px;
  color: #888;
  margin-left: auto;
}

/* ── Declaration ────────────────────────────────────────── */
.declaration-heading {
  font-size: 14px;
  font-weight: 600;
  color: #1a1a1a;
  margin-top: 8px;
}
.checkbox-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  cursor: pointer;
}
.checkbox-input {
  width: 20px;
  height: 20px;
  margin-top: 2px;
  flex-shrink: 0;
  accent-color: #0066cc;
}
.checkbox-label-text {
  font-size: 12px;
  line-height: 1.5;
  color: #444;
}

/* ── Upload Box ─────────────────────────────────────────── */
.upload-box {
  width: 100%;
  height: 80px;
  background-color: #fafbfc;
  border: 2px dashed #d0d5dd;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #666;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.2s, background-color 0.2s;
}
.upload-box:hover {
  border-color: #0066cc;
  background-color: #f0f6ff;
}
.upload-icon {
  width: 20px;
  height: 20px;
  color: #888;
}

/* ── Error Banner ───────────────────────────────────────── */
.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #d32f2f;
  font-size: 13px;
  padding: 12px 16px;
  background-color: #ffebee;
  border: 1px solid #f5c6cb;
  border-left: 4px solid #d32f2f;
  border-radius: 8px;
  margin-bottom: 20px;
}
.error-banner-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: #d32f2f;
}

/* ── Resubmission Banner ────────────────────────────────── */
.resubmission-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: #e3f2fd;
  border: 1px solid #90caf9;
  border-left: 4px solid #1976d2;
  padding: 14px 18px;
  border-radius: 8px;
  margin-bottom: 20px;
}
.resubmission-icon {
  width: 20px;
  height: 20px;
  color: #1565c0;
  flex-shrink: 0;
  margin-top: 2px;
}
.resubmission-title {
  font-weight: 600;
  color: #1565c0;
  margin-bottom: 4px;
  font-size: 14px;
}
.resubmission-text {
  font-size: 13px;
  color: #1976d2;
  line-height: 1.5;
}

/* ── Success Card ───────────────────────────────────────── */
.success-card {
  text-align: center;
  padding: 48px 24px;
  max-width: 480px;
  margin: 48px auto;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
}
.success-icon-circle {
  width: 64px;
  height: 64px;
  background: #e8f5e9;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 24px;
}
.success-icon-circle svg {
  width: 32px;
  height: 32px;
  color: #388e3c;
}
.success-heading {
  font-size: 22px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 12px;
}
.success-text {
  font-size: 14px;
  color: #555;
  line-height: 1.6;
  margin: 0 0 32px;
}

/* ── Action Buttons ─────────────────────────────────────── */
.action-container {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
  padding-bottom: 24px;
}
.btn-reset {
  padding: 10px 24px;
  height: 44px;
  background-color: #fff;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  font-weight: 500;
  font-size: 14px;
  cursor: pointer;
  color: #333;
  transition: background-color 0.15s;
}
.btn-reset:hover {
  background-color: #f5f5f5;
}
.btn-submit {
  padding: 10px 28px;
  height: 44px;
  background-color: #0066cc;
  border: none;
  border-radius: 8px;
  color: white;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.15s;
}
.btn-submit:hover:not(:disabled) {
  background-color: #0052a3;
}
.btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ── Responsive ─────────────────────────────────────────── */
@media (max-width: 640px) {
  .form-row {
    flex-direction: column;
    gap: 16px;
  }
  .top-nav-inner {
    padding: 0 16px;
  }
  .dashboard-container {
    padding: 20px 16px 32px;
  }
  .nav-title {
    font-size: 13px;
  }
}
</style>
