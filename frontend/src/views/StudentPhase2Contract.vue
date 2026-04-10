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
      <!-- Page heading -->
      <div class="page-heading">
        <h1 class="page-title">Phase 2: Contract Submission</h1>
        <p class="page-subtitle">Step 2 of 3 (Phase 2)</p>
      </div>

      <!-- Instructions Card -->
      <div class="section-card">
        <div class="section-card-header">
          <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          <h2 class="section-card-title">Instructions</h2>
        </div>
        <ol class="instruction-list">
          <li>Download the Phase 2 Agreement Form template below.</li>
          <li>Have the document signed by University and Company.</li>
          <li>Scan the signed document and save as PDF.</li>
          <li>Upload the PDF file below.</li>
        </ol>

        <!-- Download Template -->
        <div class="download-box">
          <div class="download-file-info">
            <svg class="download-file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            <span class="download-file-name">{{ templateFileName }}</span>
          </div>
          <button class="btn-download" @click="downloadTemplate">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Download Template
          </button>
        </div>
      </div>

      <!-- Upload Card -->
      <div class="section-card">
        <div class="section-card-header">
          <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          <h2 class="section-card-title">Upload Signed Agreement</h2>
        </div>

        <!-- Upload Zone -->
        <div
          class="upload-zone"
          @dragover="handleDragOver"
          @dragleave="handleDragLeave"
          @drop="handleDrop"
          :class="{ 'drag-active': isDragging }"
        >
          <svg class="upload-cloud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z"/></svg>
          <div class="upload-heading">
            {{
              uploadedFile
                ? `File: ${uploadedFile.name}`
                : "Drag & drop your signed PDF here"
            }}
          </div>
          <div class="upload-hint">
            Only PDF files accepted (Max 10MB)
          </div>
          <button class="btn-browse" @click="triggerFileInput">
            Browse Files
          </button>
          <input
            ref="fileInput"
            type="file"
            accept=".pdf"
            style="display: none"
            @change="handleFileSelect"
          />
        </div>

        <!-- Error Message -->
        <div v-if="errorMessage" class="error-banner">
          <svg class="error-banner-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          {{ errorMessage }}
        </div>
      </div>

      <!-- Submit -->
      <div class="action-container">
        <button
          class="btn-submit"
          @click="submitContract"
          :disabled="!uploadedFile"
        >
          {{ isSubmitting ? "Submitting..." : "Submit Contract" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { authStore } from "@/store/auth.js";

export default {
  name: "StudentPhase2Contract",
  data() {
    return {
      authStore,
      logoUrl: '/hkbu-logo.png',
      templateFileName: "Phase2_Agreement_Template.docx",
      uploadedFile: null,
      isDragging: false,
      errorMessage: "",
      isSubmitting: false,
      submissionId: null,
    };
  },
  async created() {
    // Load the current submission ID so we can link the phase 2 contract to it
    try {
      const email = authStore.email;
      if (!email) return;
      const url = createApiUrl(`/api/submissions?email=${encodeURIComponent(email)}&limit=1`);
      const res = await fetch(url);
      if (res.ok) {
        const body = await res.json();
        const list = Array.isArray(body) ? body : (body.data || []);
        if (list.length > 0) {
          // Get the most recent non-rejected submission
          let active = list.find(s => s.status !== 'Rejected');
          if (!active) active = list[0];
          this.submissionId = active.id || active._id;
        }
      }
    } catch (err) {
      console.error('[Phase2] Error loading submission:', err);
    }
  },
  methods: {
    downloadTemplate() {
      // Download the Phase 2 agreement template from backend
      const link = document.createElement('a');
      link.href = createApiUrl('/templates/phase2-agreement');
      link.download = 'Phase2_Agreement_Template.docx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    triggerFileInput() {
      this.$refs.fileInput.click();
    },
    handleFileSelect(event) {
      const files = event.target.files;
      if (files.length > 0) {
        this.processFile(files[0]);
      }
    },
    handleDragOver(event) {
      event.preventDefault();
      this.isDragging = true;
    },
    handleDragLeave() {
      this.isDragging = false;
    },
    handleDrop(event) {
      event.preventDefault();
      this.isDragging = false;
      const files = event.dataTransfer.files;
      if (files.length > 0) {
        this.processFile(files[0]);
      }
    },
    processFile(file) {
      this.errorMessage = "";

      // 驗證文件類型
      if (file.type !== "application/pdf") {
        this.errorMessage = "Only PDF files are accepted";
        return;
      }

      // 驗證文件大小 (10MB)
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        this.errorMessage = "File size exceeds 10MB limit";
        return;
      }

      this.uploadedFile = file;
    },
    async submitContract() {
      if (!this.uploadedFile) {
        this.errorMessage = "Please select a file first";
        return;
      }

      if (!this.submissionId) {
        this.errorMessage = "Could not find your submission. Please go back and try again.";
        return;
      }

      this.isSubmitting = true;

      try {
        // 構建 FormData 以上傳文件
        const formData = new FormData();
        formData.append("file", this.uploadedFile);
        formData.append("submissionId", this.submissionId);

        // 發送到後端 — new Phase 2 submission endpoint
        const response = await fetch(createApiUrl("/api/submission-phase2"), {
          method: "POST",
          body: formData,
        });

        if (response.ok) {
          alert("Agreement submitted successfully!");
          this.$router.push("/student-dashboard");
        } else {
          const errorBody = await response.json();
          this.errorMessage = errorBody.error || "Failed to submit agreement. Please try again.";
        }
      } catch (error) {
        this.errorMessage = "Network error. Please try again.";
        console.error(error);
      } finally {
        this.isSubmitting = false;
      }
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

/* ── Instructions ───────────────────────────────────────── */
.instruction-list {
  margin: 0 0 24px;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.instruction-list li {
  font-size: 14px;
  color: #555;
  line-height: 1.5;
}

/* ── Download Box ───────────────────────────────────────── */
.download-box {
  background-color: #fafbfc;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.download-file-info {
  display: flex;
  gap: 12px;
  align-items: center;
}
.download-file-icon {
  width: 24px;
  height: 24px;
  color: #0066cc;
}
.download-file-name {
  font-size: 14px;
  font-weight: 500;
  color: #1a1a1a;
}
.btn-download {
  display: flex;
  align-items: center;
  gap: 6px;
  background-color: #e8f0fe;
  color: #0066cc;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid #c2d7f2;
  transition: background-color 0.15s;
}
.btn-download:hover {
  background-color: #d4e4fc;
}
.btn-icon {
  width: 14px;
  height: 14px;
}

/* ── Upload Zone ────────────────────────────────────────── */
.upload-zone {
  min-height: 180px;
  background-color: #fafbfc;
  border: 2px dashed #d0d5dd;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 12px;
  padding: 32px;
  transition: background-color 0.2s, border-color 0.2s;
  cursor: pointer;
}
.upload-zone.drag-active {
  background-color: #f0f6ff;
  border-color: #0066cc;
}
.upload-cloud-icon {
  width: 40px;
  height: 40px;
  color: #98a2b3;
}
.upload-heading {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
}
.upload-hint {
  font-size: 13px;
  color: #888;
}
.btn-browse {
  padding: 8px 24px;
  height: 36px;
  background-color: #0066cc;
  color: white;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  border: none;
  cursor: pointer;
  transition: background-color 0.15s;
}
.btn-browse:hover {
  background-color: #0052a3;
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
  margin-top: 16px;
}
.error-banner-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  color: #d32f2f;
}

/* ── Action Buttons ─────────────────────────────────────── */
.action-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
.btn-submit {
  padding: 10px 28px;
  height: 44px;
  background-color: #0066cc;
  color: white;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  border: none;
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
  .top-nav-inner {
    padding: 0 16px;
  }
  .dashboard-container {
    padding: 20px 16px 32px;
  }
  .nav-title {
    font-size: 13px;
  }
  .download-box {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
}
</style>
