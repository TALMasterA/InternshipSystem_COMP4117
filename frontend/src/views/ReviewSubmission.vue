<template>
  <div class="review-page">
    <!-- Header -->
    <div class="header-bar">
      <div style="font-size: 20px; font-weight: 600; color: var(--color-foreground)">
        Review Submission
      </div>
      <span class="back-link" @click="$router.push('/student-dashboard')">
        ← Back to Dashboard
      </span>
    </div>

    <!-- Loading -->
    <div v-if="loading" style="text-align: center; padding: 40px; color: var(--color-foreground-secondary)">
      Loading your submission…
    </div>

    <!-- No submission yet -->
    <div v-else-if="!submission" class="empty-card">
      <div style="font-size: 48px; margin-bottom: 12px">📋</div>
      <div style="font-size: 16px; font-weight: 600; color: var(--color-foreground)">
        No Submission Found
      </div>
      <div style="font-size: 13px; color: var(--color-foreground-secondary); margin-top: 6px">
        You have not submitted an internship application yet.
      </div>
      <button class="btn-primary" style="margin-top: 20px" @click="$router.push('/submission-form')">
        Submit Application
      </button>
    </div>

    <!-- Submission detail -->
    <template v-else>
      <!-- Status banner -->
      <div class="status-banner" :class="statusBannerClass">
        <div style="font-size: 13px; font-weight: 500">Application Status</div>
        <div style="font-size: 18px; font-weight: 700; margin-top: 4px">{{ submission.status }}</div>
        <div v-if="submission.teacherMessage" style="font-size: 13px; margin-top: 8px; opacity: 0.9">
          PO Note: {{ submission.teacherMessage }}
        </div>
      </div>

      <!-- Submission info card -->
      <div class="section-card">
        <div class="section-title">Submission Details</div>

        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Student Name</div>
            <div class="info-value">{{ submission.studentName }}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Student ID</div>
            <div class="info-value">{{ submission.studentId }}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Organization</div>
            <div class="info-value">{{ submission.organization }}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Position</div>
            <div class="info-value">{{ submission.position }}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Duration</div>
            <div class="info-value">{{ submission.duration || '—' }}</div>
          </div>
          <div class="info-item">
            <div class="info-label">Submitted At</div>
            <div class="info-value">{{ formatDate(submission.submittedAt) }}</div>
          </div>
        </div>
      </div>

      <!-- Next step guidance -->
      <div class="section-card" v-if="submission.status === 'Approved'">
        <div class="section-title" style="color: var(--color-success)">✓ Approved — Next Step</div>
        <div style="font-size: 13px; color: var(--color-foreground-secondary); line-height: 1.6">
          Your application has been approved. Please proceed to Phase 2 and upload your signed internship agreement.
        </div>
        <button class="btn-primary" @click="$router.push('/student-phase2-contract')">
          Proceed to Phase 2 →
        </button>
      </div>

      <div class="section-card" v-else-if="submission.status === 'Rejected'">
        <div class="section-title" style="color: var(--color-error)">✗ Rejected — Action Required</div>
        <div style="font-size: 13px; color: var(--color-foreground-secondary); line-height: 1.6">
          Your application was not approved. Please review the PO feedback above, make corrections, and resubmit.
        </div>
        <button class="btn-primary" @click="$router.push('/submission-form')">
          Edit &amp; Resubmit
        </button>
      </div>
    </template>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";

export default {
  name: "ReviewSubmission",
  data() {
    return {
      loading: true,
      submission: null,
    };
  },
  computed: {
    statusBannerClass() {
      if (!this.submission) return "";
      const s = (this.submission.status || "").toLowerCase();
      if (s === "approved") return "banner-approved";
      if (s === "rejected") return "banner-rejected";
      return "banner-pending";
    },
  },
  created() {
    // Load the most recent submission for this student
    fetch(createApiUrl("/api/submissions"))
      .then((r) => r.json())
      .then((list) => {
        if (!Array.isArray(list) || list.length === 0) {
          this.loading = false;
          return;
        }
        // Get the full detail for the first (most recent) submission
        const first = list[list.length - 1];
        return fetch(createApiUrl(`/api/submission/${first.id}`))
          .then((r) => r.json())
          .then((detail) => {
            this.submission = detail;
          });
      })
      .catch((err) => console.error("Failed to load submission:", err))
      .finally(() => { this.loading = false; });
  },
  methods: {
    formatDate(iso) {
      if (!iso) return "—";
      try {
        return new Date(iso).toLocaleDateString("en-HK", {
          year: "numeric", month: "short", day: "numeric",
        });
      } catch (_) {
        return iso;
      }
    },
  },
};
</script>

<style scoped>
.review-page {
  max-width: 800px;
  margin: 0 auto;
  padding: var(--spacing-xl);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--spacing-md);
}

.back-link {
  font-size: 13px;
  color: var(--color-primary);
  cursor: pointer;
}

.empty-card {
  text-align: center;
  padding: 60px var(--spacing-xl);
  background: var(--color-background-secondary);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
}

.status-banner {
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  color: white;
}

.banner-approved { background-color: var(--color-success); }
.banner-rejected { background-color: var(--color-error); }
.banner-pending  { background-color: var(--color-warning); }

.section-card {
  background: var(--color-background-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-foreground);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-md);
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--color-foreground-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-value {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-foreground);
}

.btn-primary {
  align-self: flex-start;
  padding: 10px 24px;
  background-color: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover { opacity: 0.9; }
</style>
