<template>
  <div class="form-page">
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
        <input type="text" class="input-field" v-model="formData.fullName" />
      </div>
      <div>
        <div class="input-label">Student ID *</div>
        <input type="text" class="input-field" v-model="formData.studentId" />
      </div>
      <div>
        <div class="input-label">Programme & Concentration *</div>
        <select class="input-field" v-model="formData.programme">
          <option value="">Select Programme...</option>
          <option value="bsc-computing">B.Sc. Computing</option>
          <option value="bsc-data-science">B.Sc. Data Science</option>
          <option value="bsc-it">B.Sc. Information Technology</option>
        </select>
      </div>
    </div>

    <!-- Section 2: Internship Details -->
    <div class="section-header">
      <div class="section-title">Internship Details</div>
    </div>
    <div class="form-section">
      <div>
        <div class="input-label">Organization Name *</div>
        <input
          type="text"
          class="input-field"
          v-model="formData.organizationName"
        />
      </div>
      <div>
        <div class="input-label">Position Title *</div>
        <input
          type="text"
          class="input-field"
          v-model="formData.positionTitle"
        />
      </div>

      <div style="display: flex; gap: var(--spacing-md)">
        <div style="flex: 1">
          <div class="input-label">Internship Duration (From - To) *</div>
          <input
            type="text"
            class="input-field"
            v-model="formData.duration"
            placeholder="DD/MM/YYYY - DD/MM/YYYY"
          />
        </div>
        <div style="flex: 1">
          <div class="input-label">Hours per Week *</div>
          <input
            type="number"
            class="input-field"
            v-model="formData.hoursPerWeek"
          />
        </div>
      </div>

      <div>
        <div class="input-label">Organization Website</div>
        <input type="url" class="input-field" v-model="formData.website" />
      </div>
      <div>
        <div class="input-label">Supervisor Name (Q9) *</div>
        <input
          type="text"
          class="input-field"
          v-model="formData.supervisorName"
        />
      </div>

      <div style="display: flex; gap: var(--spacing-md)">
        <div style="flex: 1">
          <div class="input-label">Email *</div>
          <input
            type="email"
            class="input-field"
            v-model="formData.supervisorEmail"
          />
        </div>
        <div style="flex: 1">
          <div class="input-label">Phone *</div>
          <input
            type="tel"
            class="input-field"
            v-model="formData.supervisorPhone"
          />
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
          class="input-field"
          style="height: 120px"
          v-model="formData.description"
          @input="updateCharCount"
        >
        </textarea>
        <div
          style="
            text-align: right;
            font-size: 11px;
            color: var(--color-foreground-secondary);
            margin-top: 4px;
          "
        >
          {{ charCount }} / 300 characters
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

      <div style="display: flex; gap: var(--spacing-md)">
        <input
          type="checkbox"
          style="width: 20px; height: 20px"
          v-model="formData.confirmNotStarted"
        />
        <div style="font-size: 12px; line-height: 1.5">
          Q12: I confirm that I have not yet started this internship and will
          only begin after receiving final approval from the Programme Office.
          (1)
        </div>
      </div>

      <div style="display: flex; gap: var(--spacing-md)">
        <input
          type="checkbox"
          style="width: 20px; height: 20px"
          v-model="formData.confirmCompliance"
        />
        <div style="font-size: 12px; line-height: 1.5">
          Q13: I understand that failure to comply with submission guidelines
          may result in no academic credit. (1)
        </div>
      </div>
    </div>

    <!-- Error Message -->
    <div
      v-if="errorMessage"
      style="
        color: #d32f2f;
        font-size: 12px;
        padding: 8px;
        background-color: #ffebee;
        border-radius: 4px;
        margin-top: var(--spacing-md);
      "
    >
      {{ errorMessage }}
    </div>

    <div class="action-container">
      <button class="btn-reset" @click="resetForm">Reset</button>
      <button class="btn-submit" @click="submitForm" :disabled="isSubmitting">
        {{ isSubmitting ? "Submitting..." : "Submit" }}
      </button>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";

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
        hoursPerWeek: "",
        website: "",
        supervisorName: "",
        supervisorEmail: "",
        supervisorPhone: "",
        description: "",
        confirmNotStarted: false,
        confirmCompliance: false,
      },
      uploadedFile: null,
      charCount: 0,
      errorMessage: "",
      isSubmitting: false,
    };
  },
  methods: {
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
    validateForm() {
      this.errorMessage = "";

      // 驗證必填欄位
      if (!this.formData.fullName) {
        this.errorMessage = "Full Name is required";
        return false;
      }
      if (!this.formData.studentId) {
        this.errorMessage = "Student ID is required";
        return false;
      }
      if (!this.formData.programme) {
        this.errorMessage = "Programme is required";
        return false;
      }
      if (!this.formData.organizationName) {
        this.errorMessage = "Organization Name is required";
        return false;
      }
      if (!this.formData.positionTitle) {
        this.errorMessage = "Position Title is required";
        return false;
      }
      if (!this.formData.duration) {
        this.errorMessage = "Internship Duration is required";
        return false;
      }
      if (!this.formData.hoursPerWeek) {
        this.errorMessage = "Hours per Week is required";
        return false;
      }
      if (!this.formData.supervisorName) {
        this.errorMessage = "Supervisor Name is required";
        return false;
      }
      if (!this.formData.supervisorEmail) {
        this.errorMessage = "Supervisor Email is required";
        return false;
      }
      if (!this.formData.supervisorPhone) {
        this.errorMessage = "Supervisor Phone is required";
        return false;
      }
      if (!this.formData.description) {
        this.errorMessage = "Internship Description is required";
        return false;
      }
      if (!this.formData.confirmNotStarted) {
        this.errorMessage =
          "You must confirm you have not started the internship";
        return false;
      }
      if (!this.formData.confirmCompliance) {
        this.errorMessage =
          "You must confirm compliance with submission guidelines";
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
        hoursPerWeek: "",
        website: "",
        supervisorName: "",
        supervisorEmail: "",
        supervisorPhone: "",
        description: "",
        confirmNotStarted: false,
        confirmCompliance: false,
      };
      this.uploadedFile = null;
      this.charCount = 0;
      this.errorMessage = "";
      alert("Form reset");
    },
    async submitForm() {
      if (!this.validateForm()) {
        return;
      }

      this.isSubmitting = true;

      try {
        const formDataToSend = new FormData();
        formDataToSend.append("data", JSON.stringify(this.formData));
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
          alert("Form submitted! Proceeding to Phase 2...");
          this.$router.push("/student-phase2-contract");
        } else {
          this.errorMessage = "Failed to submit form. Please try again.";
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
