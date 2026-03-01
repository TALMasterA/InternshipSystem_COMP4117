<template>
  <div class="page-container">
    <!-- Header -->
    <div class="header">
      <h1
        style="
          font-size: 24px;
          font-weight: 600;
          color: var(--color-foreground);
          margin: 0;
        "
      >
        Phase 2: Contract Submission
      </h1>
      <div style="font-size: 12px; color: var(--color-foreground-secondary)">
        Step 2 of 3 (Phase 2)
      </div>
    </div>

    <!-- Main Content -->
    <div class="main-card">
      <!-- Instructions -->
      <div>
        <div
          style="
            font-size: 16px;
            font-weight: 600;
            color: var(--color-foreground);
            margin-bottom: 6px;
          "
        >
          Instructions
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px">
          <div
            style="font-size: 14px; color: var(--color-foreground-secondary)"
          >
            1. Download the Phase 2 Agreement Form template below.
          </div>
          <div
            style="font-size: 14px; color: var(--color-foreground-secondary)"
          >
            2. Have the document signed by University and Company.
          </div>
          <div
            style="font-size: 14px; color: var(--color-foreground-secondary)"
          >
            3. Scan the signed document and save as PDF.
          </div>
          <div
            style="font-size: 14px; color: var(--color-foreground-secondary)"
          >
            4. Upload the PDF file below.
          </div>
        </div>
      </div>

      <!-- Download Template -->
      <div class="download-box">
        <div style="display: flex; gap: 12px; align-items: center">
          <div style="font-size: 24px">📄</div>
          <div
            style="
              font-size: 14px;
              font-weight: 500;
              color: var(--color-foreground);
            "
          >
            {{ templateFileName }}
          </div>
        </div>
        <button class="btn-download" @click="downloadTemplate">
          Download Template
        </button>
      </div>

      <!-- Upload Zone -->
      <div
        class="upload-zone"
        @dragover="handleDragOver"
        @dragleave="handleDragLeave"
        @drop="handleDrop"
        :class="{ 'drag-active': isDragging }"
      >
        <div style="font-size: 32px">☁️</div>
        <div
          style="
            font-size: 16px;
            font-weight: 600;
            color: var(--color-foreground);
          "
        >
          {{
            uploadedFile
              ? `File: ${uploadedFile.name}`
              : "Drag & drop your signed PDF here"
          }}
        </div>
        <div style="font-size: 12px; color: var(--color-foreground-secondary)">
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
      <div
        v-if="errorMessage"
        style="
          color: #d32f2f;
          font-size: 12px;
          padding: 8px;
          background-color: #ffebee;
          border-radius: 4px;
        "
      >
        {{ errorMessage }}
      </div>
    </div>

    <!-- Footer -->
    <div style="display: flex; justify-content: flex-end">
      <button
        class="btn-submit"
        @click="submitContract"
        :disabled="!uploadedFile"
      >
        {{ isSubmitting ? "Submitting..." : "Submit Contract" }}
      </button>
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
.page-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.header {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.main-card {
  background-color: var(--color-background-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.download-box {
  background-color: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.upload-zone {
  height: 180px;
  background-color: var(--color-background);
  border: 2px dashed var(--color-border);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 12px;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease;
  cursor: pointer;
}

.upload-zone.drag-active {
  background-color: #f0f7ff;
  border-color: var(--color-primary);
}

.btn-download {
  background-color: var(--color-primary-light);
  color: var(--color-primary);
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: none;
}

.btn-download:hover {
  opacity: 0.9;
}

.btn-browse {
  width: 120px;
  height: 36px;
  background-color: var(--color-primary);
  color: white;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  border: none;
  cursor: pointer;
}

.btn-browse:hover {
  opacity: 0.9;
}

.btn-submit {
  width: 150px;
  height: 44px;
  background-color: var(--color-primary);
  color: white;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  border: none;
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
