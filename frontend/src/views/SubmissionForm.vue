<template>
  <div class="form-page">

    <!-- ===== SUCCESS STATE ===== -->
    <div v-if="submitSuccess" style="text-align: center; padding: 48px 24px; max-width: 480px; margin: 48px auto;">
      <div style="width: 64px; height: 64px; background: #e8f5e9; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; font-size: 32px; color: #388e3c;">&#10003;</div>
      <h2 style="font-size: 22px; font-weight: 600; color: #1a1a1a; margin: 0 0 12px;">Application Submitted!</h2>
      <p style="font-size: 14px; color: #555; line-height: 1.6; margin: 0 0 32px;">Your internship application has been received and is under review. The Programme Office will notify you of the outcome.</p>
      <button class="btn-submit" style="width: auto; padding: 10px 28px;" @click="$router.push('/student-dashboard')">Go to My Dashboard</button>
    </div>

    <!-- ===== FORM CONTENT ===== -->
    <template v-if="!submitSuccess">
    
    <!-- Resubmission Banner -->
    <div v-if="isResubmission" style="background: #e3f2fd; border: 1px solid #1976d2; border-left: 4px solid #1976d2; padding: 12px 16px; border-radius: 4px; margin-bottom: var(--spacing-lg)">
      <div style="font-weight: 600; color: #1565c0; margin-bottom: 4px">📝 Resubmission Mode</div>
      <div style="font-size: 13px; color: #1976d2">You are submitting a new application. Your previous rejected submission will be kept for records. Please review and update the information below.</div>
    </div>
    
    <!-- Header -->
    <div style="margin-bottom: var(--spacing-lg)">
      <h1
        style="
          font-size: 28px;
          font-weight: 600;
          margin: 0;
          color: var(--color-foreground);
        "
      >
        Internship Information Submission
      </h1>
      <p
        style="
          font-size: 14px;
          color: var(--color-foreground-secondary);
          margin: 8px 0 0 0;
        "
      >
        HSWB3005 Summer Internship - Complete all required fields below
      </p>
    </div>

    <!-- Section 1: Student Details -->
    <div class="section-header">
      <div class="section-title">Student Details</div>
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
          <option value="bsc-computing">B.Sc. Computing</option>
          <option value="bsc-data-science">B.Sc. Data Science</option>
          <option value="bsc-it">B.Sc. Information Technology</option>
        </select>
        <div v-if="errors.programme" class="field-error">{{ errors.programme }}</div>
      </div>
    </div>

    <!-- Section 2: Internship Details -->
    <div class="section-header">
      <div class="section-title">Internship Details</div>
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

      <div style="display: flex; gap: var(--spacing-md)">
        <div style="flex: 1">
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
        <div style="flex: 1">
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

      <div style="display: flex; gap: var(--spacing-md)">
        <div style="flex: 1">
          <div class="input-label">Start Date *</div>
          <input
            type="date"
            :class="['input-field', errors.startDate ? 'input-error' : '']"
            v-model="formData.startDate"
            @blur="touch('startDate')"
          />
          <div v-if="errors.startDate" class="field-error">{{ errors.startDate }}</div>
        </div>
        <div style="flex: 1">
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

      <div style="display: flex; gap: var(--spacing-md)">
        <div style="flex: 1">
          <div class="input-label">Supervisor Email *</div>
          <input type="email" :class="['input-field', errors.supervisorEmail ? 'input-error' : '']" v-model="formData.supervisorEmail" @blur="touch('supervisorEmail')" />
          <div v-if="errors.supervisorEmail" class="field-error">{{ errors.supervisorEmail }}</div>
        </div>
        <div style="flex: 1">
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

    <!-- Section 3: Description & Declaration -->
    <div class="section-header">
      <div class="section-title">Internship Description & Declaration</div>
    </div>
    <div class="form-section">
      <div>
        <div class="input-label">
          Q11: Internship Description & Alignment with Programme (Max 300 words)
          *
        </div>
        <textarea
          :class="['input-field', errors.description ? 'input-error' : '']"
          style="height: 120px"
          v-model="formData.description"
          @input="updateCharCount"
          @blur="touch('description')"
        >
        </textarea>
        <div style="display: flex; justify-content: space-between; margin-top: 4px">
          <div v-if="errors.description" class="field-error" style="margin: 0">{{ errors.description }}</div>
          <div style="font-size: 11px; color: var(--color-foreground-secondary); margin-left: auto">
            {{ charCount }} / 300 characters
          </div>
        </div>
      </div>

      <div
        style="
          font-size: 14px;
          font-weight: 600;
          color: var(--color-foreground);
          margin-top: 8px;
        "
      >
        Declarations & Confirmations
      </div>

      <div>
        <div style="display: flex; gap: var(--spacing-md); align-items: flex-start">
          <input type="checkbox" style="width: 20px; height: 20px; margin-top: 2px; flex-shrink: 0" v-model="formData.confirmNotStarted" />
          <div style="font-size: 12px; line-height: 1.5">
            Q12: I confirm that I have not yet started this internship and will only begin after receiving final approval from the Programme Office. (1)
          </div>
        </div>
        <div v-if="errors.confirmNotStarted" class="field-error">{{ errors.confirmNotStarted }}</div>
      </div>

      <div>
        <div style="display: flex; gap: var(--spacing-md); align-items: flex-start">
          <input type="checkbox" style="width: 20px; height: 20px; margin-top: 2px; flex-shrink: 0" v-model="formData.confirmCompliance" />
          <div style="font-size: 12px; line-height: 1.5">
            Q13: I understand that failure to comply with submission guidelines may result in no academic credit. (1)
          </div>
        </div>
        <div v-if="errors.confirmCompliance" class="field-error">{{ errors.confirmCompliance }}</div>
      </div>
    </div>

    <!-- Summary Error -->
    <div
      v-if="errorMessage"
      style="color: #d32f2f; font-size: 13px; padding: 10px 14px; background-color: #ffebee; border: 1px solid #f5c6cb; border-left: 4px solid #d32f2f; border-radius: 4px; margin-top: var(--spacing-md);"
    >
      ⚠ {{ errorMessage }}
    </div>

    <div class="action-container">
      <button class="btn-reset" @click="resetForm">Reset</button>
      <button class="btn-submit" @click="submitForm" :disabled="isSubmitting">
        {{ isSubmitting ? "Submitting..." : "Submit" }}
      </button>
    </div>
    </template><!-- end form content -->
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
                    <h1>Internship Information Submission</h1>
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
.form-page {
  max-width: 900px;
  margin: 0 auto;
  padding: var(--spacing-xl);
}

.form-section {
  background-color: var(--color-background-secondary);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin-top: var(--spacing-sm);
}

.section-header {
  margin-top: var(--spacing-lg);
  padding-bottom: var(--spacing-xs);
  border-bottom: 2px solid var(--color-border);
  margin-bottom: var(--spacing-md);
}

.section-title {
  color: var(--color-foreground);
  font-size: 16px;
  font-weight: 600;
}

.input-label {
  color: var(--color-foreground);
  font-size: 13px;
  font-weight: 500;
  margin-bottom: var(--spacing-xs);
}

.input-field {
  width: 100%;
  height: 40px;
  background-color: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 12px;
  box-sizing: border-box;
  font-family: "Inter", sans-serif;
}

textarea.input-field {
  height: 120px;
  padding: 12px;
  resize: vertical;
}

.upload-box {
  width: 100%;
  height: 80px;
  background-color: var(--color-background);
  border: 2px solid var(--color-border);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-foreground-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.upload-box:hover {
  background-color: #f5f5f5;
}

.action-container {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-md);
  margin-top: var(--spacing-lg);
}

.btn-reset {
  width: 120px;
  height: 44px;
  background-color: var(--color-background-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-weight: 500;
  cursor: pointer;
}

.btn-reset:hover {
  opacity: 0.9;
}

.input-error {
  border-color: #d32f2f !important;
  background-color: #fff8f8;
}

.field-error {
  color: #d32f2f;
  font-size: 11px;
  margin-top: 3px;
}

.btn-submit {
  width: 140px;
  height: 44px;
  background-color: var(--color-success);
  border: none;
  border-radius: var(--radius-md);
  color: white;
  font-weight: 600;
  cursor: pointer;
}

.btn-submit:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
