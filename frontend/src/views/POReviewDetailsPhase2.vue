<template>
  <div class="review-page">
    <div class="header">
      <div>
        <div style="font-size: 18px; font-weight: 600">
          Review Phase 2: {{ submission.studentName }} — {{ submission.organization }}
        </div>
        <div style="font-size: 12px; color: var(--color-foreground-secondary); margin-top: 4px">
          Phase 2 Submitted {{ formatDate(submission.phase2SubmittedAt) }}
        </div>
      </div>
      <a class="back-link" @click="goBack">← Back to Queue</a>
    </div>

    <div v-if="loading" style="padding: 40px; text-align: center; color: var(--color-foreground-secondary)">
      Loading submission…
    </div>

    <div v-else class="flex-column" style="gap: var(--spacing-lg)">

      <!-- Current status banner -->
      <div class="section-card" style="flex-direction: row; align-items: center; justify-content: space-between; padding: 12px var(--spacing-lg)">
        <div style="font-size: 13px; font-weight: 600">Phase 2 Status</div>
        <span class="status-badge" :class="'status-' + (submission.phase2Status || 'submitted').toLowerCase().replace(' ', '-')">
          {{ submission.phase2Status || 'Submitted' }}
        </span>
      </div>

      <!-- Section 1: Student & Phase 1 Details -->
      <div class="section-card">
        <div class="section-title">Student & Phase 1 Details</div>
        <div class="info-grid">
          <div class="info-field">
            <div class="info-label">Full Name</div>
            <div class="info-value">{{ submission.studentName }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Student ID</div>
            <div class="info-value">{{ submission.studentId }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Organization</div>
            <div class="info-value">{{ submission.organization }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Position</div>
            <div class="info-value">{{ submission.position }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Phase 1 Status</div>
            <div class="info-value">
              <span class="status-badge" :class="'status-' + (submission.status || 'Pending').toLowerCase()">
                {{ submission.status || 'Pending' }}
              </span>
            </div>
          </div>
          <div class="info-field">
            <div class="info-label">Phase 1 Submitted</div>
            <div class="info-value">{{ formatDate(submission.submittedAt) }}</div>
          </div>
        </div>
      </div>

      <!-- Section 2: Uploaded Agreement -->
      <div class="section-card" v-if="submission.phase2UploadedFile">
        <div class="section-title">Uploaded Agreement</div>
        <a :href="phase2DownloadUrl()" target="_blank" style="color: var(--color-primary); font-size: 13px">
          📎 {{ displayFileName(submission.phase2UploadedFile) }}
        </a>
        <button class="btn-download" @click="downloadPDF" style="margin-top: 12px; width: fit-content">
          📄 Download PDF
        </button>
      </div>

      <!-- Section 3: PO Decision -->
      <div class="section-card">
        <div class="section-title">Programme Officer Decision</div>

        <div v-if="submission.phase2Message" style="margin-bottom: var(--spacing-md)">
          <div class="info-label">Previous Feedback</div>
          <div class="description-box" style="color: var(--color-foreground-secondary)">{{ submission.phase2Message }}</div>
        </div>

        <div style="font-size: 13px; font-weight: 500; margin-bottom: 6px">Decision</div>
        <div style="display: flex; gap: var(--spacing-md); margin-bottom: var(--spacing-md)">
          <button
            class="btn-decision"
            :class="poDecision === 'approved' ? 'btn-approve-active' : 'btn-approve'"
            @click="poDecision = 'approved'">
            ✓ Approve
          </button>
          <button
            class="btn-decision"
            :class="poDecision === 'rejected' ? 'btn-reject-active' : 'btn-reject'"
            @click="poDecision = 'rejected'">
            ✗ Reject
          </button>
        </div>

        <div style="font-size: 13px; font-weight: 500; margin-bottom: 6px">Feedback (optional for approval, required for rejection)</div>
        <textarea
          v-model="poMessage"
          rows="6"
          placeholder="Add any notes or feedback…"
          style="
            width: 100%;
            padding: 12px;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-md);
            font-family: inherit;
            font-size: 13px;
            color: var(--color-foreground);
            background-color: var(--color-background);
            resize: vertical;
          "
        ></textarea>

        <!-- Error / Success Messages -->
        <div v-if="saveError" style="color: #d32f2f; font-size: 12px; margin-top: 8px; padding: 8px; background-color: #ffebee; border-radius: 4px">
          ⚠ {{ saveError }}
        </div>
        <div v-if="saveSuccess" style="color: #388e3c; font-size: 12px; margin-top: 8px; padding: 8px; background-color: #e8f5e9; border-radius: 4px">
          ✓ Decision saved successfully!
        </div>

        <!-- Save Button -->
        <button
          class="btn-save"
          @click="saveDecision"
          :disabled="saving"
          style="margin-top: 16px"
        >
          {{ saving ? "Saving…" : "Save Decision" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { authStore } from "@/store/auth.js";

export default {
  name: "POReviewDetailsPhase2",
  data() {
    return {
      authStore,
      loading: true,
      submission: {},
      poDecision: "pending",
      poMessage: "",
      saving: false,
      saveError: "",
      saveSuccess: false,
    };
  },
  created() {
    const id = this.$route.params.id;
    fetch(createApiUrl(`/api/submission/${id}`))
      .then((r) => r.json())
      .then((data) => {
        if (data && data.id) {
          this.submission = data;
          this.poDecision = (data.phase2Status || "submitted").toLowerCase() === "approved" ? "approved" : 
                           (data.phase2Status || "submitted").toLowerCase() === "rejected" ? "rejected" : "pending";
          this.poMessage  = data.phase2Message || "";
        }
      })
      .catch((err) => console.error("Failed to load submission:", err))
      .finally(() => { this.loading = false; });
  },
  methods: {
    formatDate(ts) {
      if (!ts) return "—";
      return new Date(ts).toLocaleDateString("en-HK", { day: "numeric", month: "short", year: "numeric" });
    },
    goBack() {
      this.$router.push("/po-dashboard-phase2");
    },
    phase2DownloadUrl() {
      const id = this.submission.id || this.$route.params.id;
      return id ? createApiUrl(`/api/submission/${id}/download/phase2-pdf`) : '#';
    },
    displayFileName(fileRef) {
      if (!fileRef) return 'agreement.pdf';
      return fileRef.startsWith('azure:') ? fileRef.slice('azure:'.length) : fileRef;
    },
    async saveDecision() {
      if (this.poDecision === "rejected" && !this.poMessage.trim()) {
        this.saveError = "Please provide feedback before rejecting.";
        return;
      }
      this.saveError = "";
      this.saveSuccess = false;
      this.saving = true;
      try {
        const id = this.submission.id || this.$route.params.id;
        const resp = await fetch(createApiUrl(`/api/submission/${id}/phase2-approval`), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            approval: this.poDecision,
            message: this.poMessage,
            reviewerName: authStore.name || '',
            reviewerEmail: authStore.email || '',
            reviewerUserId: authStore.userId || '',
          }),
        });
        const data = await resp.json();
        if (data && data.success) {
          this.submission.phase2Status = this.poDecision === "approved" ? "Approved" : 
                                         this.poDecision === "rejected" ? "Rejected" : "Submitted";
          this.submission.phase2Message = this.poMessage;
          this.saveSuccess = true;
          setTimeout(() => { this.saveSuccess = false; }, 3000);
        } else {
          this.saveError = "Failed to save decision. Please try again.";
        }
      } catch (err) {
        console.error(err);
        this.saveError = "Network error. Please try again.";
      } finally {
        this.saving = false;
      }
    },
    downloadPDF() {
      const url = this.phase2DownloadUrl();
      const a = document.createElement("a");
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
  },
};
</script>

<style scoped>
.review-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--spacing-md);
}

.back-link {
  color: var(--color-primary);
  font-size: 12px;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  margin-top: 4px;
}
.back-link:hover { opacity: 0.8; }

.section-card {
  background-color: var(--color-background-secondary);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-foreground);
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--spacing-md);
}

.info-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--color-foreground-secondary);
  text-transform: uppercase;
}

.info-value {
  font-size: 13px;
  color: var(--color-foreground);
  word-break: break-word;
}

.description-box {
  background-color: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 12px;
  font-size: 13px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.btn-decision {
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-background);
  color: var(--color-foreground);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-approve:hover {
  border-color: #388e3c;
  background-color: #e8f5e9;
  color: #388e3c;
}

.btn-approve-active {
  border-color: #388e3c;
  background-color: #388e3c;
  color: white;
}

.btn-reject:hover {
  border-color: #d32f2f;
  background-color: #ffebee;
  color: #d32f2f;
}

.btn-reject-active {
  border-color: #d32f2f;
  background-color: #d32f2f;
  color: white;
}

.btn-save {
  padding: 10px 24px;
  font-size: 13px;
  font-weight: 600;
  border: none;
  border-radius: var(--radius-md);
  background-color: var(--color-primary);
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-save:hover:not(:disabled) {
  background-color: var(--color-primary-light);
  opacity: 0.9;
}

.btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-download {
  padding: 8px 12px;
  font-size: 12px;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  background-color: transparent;
  color: var(--color-primary);
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-download:hover {
  background-color: var(--color-primary-light);
}

.flex-column {
  display: flex;
  flex-direction: column;
}
</style>
