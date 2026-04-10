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
          <span class="nav-user-info">
            <svg class="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            {{ userHeaderText }}
          </span>
          <span class="nav-link nav-link-logout" @click="logout">
            <svg class="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Logout
          </span>
        </div>
      </div>
    </nav>

    <div class="dashboard-container">
      <!-- Page heading -->
      <div class="page-heading">
        <h1 class="page-title">My Internship Submission</h1>
        <p class="page-subtitle">Track the status of your internship application</p>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading-card">
        <svg class="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="31.4 31.4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="1s" repeatCount="indefinite"/></circle></svg>
        Loading your submission…
      </div>

      <!-- No Submission -->
      <div v-else-if="!submission" class="section-card empty-state-card">
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <div class="empty-text">You have not submitted an internship application yet.</div>
        <button class="btn-primary" @click="$router.push('/submission-form')">
          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Start Application
        </button>
      </div>

      <!-- Submission exists -->
      <template v-else>
        <!-- Rejection Alert -->
        <div v-if="submission.status === 'Rejected'" class="rejection-alert">
          <div class="rejection-header">
            <svg class="rejection-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Your application was Rejected
          </div>
          <div class="rejection-reason">{{ submission.teacherMessage || 'No reason provided.' }}</div>
          <button class="btn-resubmit" @click="resubmitApplication">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Submit New Application
          </button>
          <div class="rejection-note">
            Note: A new submission will be created. Your previous rejected submission will be kept for records.
          </div>
        </div>

        <!-- Status Card -->
        <div class="section-card status-overview">
          <div class="status-overview-top">
            <div>
              <div class="status-label">Current Status</div>
              <div class="status-message">{{ statusMessage }}</div>
              <div class="status-meta">
                Academic Year: {{ submission.academicYear || '—' }}
                <span v-if="submission.organization"> &nbsp;|&nbsp; {{ submission.organization }}</span>
              </div>
            </div>
            <span class="status-badge" :class="statusBadgeClass(submission.status)">{{ normalizedStatus }}</span>
          </div>
        </div>

        <!-- PO Note -->
        <div class="section-card">
          <div class="section-header">
            <div class="section-title">
              <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
              Programme Office Note
            </div>
            <span class="teacher-status" :class="teacherStatusClass">{{ teacherStatusText }}</span>
          </div>
          <div class="section-body">
            <div v-if="submission.teacherMessage">{{ submission.teacherMessage }}</div>
            <div v-else class="muted-text">No message from the Programme Office yet.</div>
          </div>
        </div>

        <!-- Submission Details Table -->
        <div class="section-card">
          <div class="section-title">
            <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            Submission Summary
          </div>
          <div class="details-table-wrap">
            <table class="details-table">
              <tbody>
                <tr v-for="row in summaryRows" :key="row.label">
                  <td class="detail-label">{{ row.label }}</td>
                  <td class="detail-value">{{ row.value || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Phase 2: Agreement Submission (only if Phase 1 approved) -->
        <div v-if="submission.status === 'Approved'" class="section-card phase2-card">
          <div class="phase2-header">
            <div>
              <div class="phase2-label">Phase 2: Signed Agreement</div>
              <div class="phase2-status-msg">{{ phase2StatusMessage }}</div>
            </div>
            <span v-if="submission.phase2Status && submission.phase2Status !== 'Not Started'" class="status-badge" :class="'status-' + submission.phase2Status.toLowerCase().replace(' ', '-')">
              {{ submission.phase2Status }}
            </span>
          </div>
          <div class="phase2-body">
            Upload your signed internship agreement document to complete Phase 2.
          </div>
          <button v-if="submission.phase2Status === 'Not Started' || submission.phase2Status === 'Rejected'" class="btn-primary" @click="$router.push('/student-phase2-contract')">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            {{ submission.phase2Status === 'Rejected' ? 'Resubmit Agreement' : 'Submit Agreement' }}
          </button>
          <div v-else class="phase2-info">
            <div v-if="submission.phase2SubmittedAt">Submitted on {{ formatDate(submission.phase2SubmittedAt) }}</div>
            <div v-if="submission.phase2Message" class="phase2-feedback">
              <strong>Feedback:</strong> {{ submission.phase2Message }}
            </div>
          </div>
        </div>

        <!-- Progress Steps -->
        <div class="section-card">
          <div class="section-title">
            <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            Form Progress
          </div>
          <div class="steps-list">
            <div
              v-for="(step, index) in steps"
              :key="index"
              class="step-item"
              :class="{ 'step-active': step.active }"
              @click="handleStepClick(step)"
            >
              <div class="check-icon" :class="{ 'icon-completed': step.completed, 'icon-current': step.active && !step.completed }">
                <svg v-if="step.completed" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" class="check-svg"><polyline points="20 6 9 17 4 12"/></svg>
                <span v-else>{{ step.number }}</span>
              </div>
              <div class="step-label" :class="{ 'step-label-active': step.active, 'step-label-completed': step.completed }">
                {{ step.title }}
              </div>
            </div>
          </div>
        </div>

        <!-- Submission History (if multiple submissions) -->
        <div v-if="allSubmissions.length > 1" class="section-card">
          <div class="section-title">
            <svg class="section-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Submission History
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Phase</th>
                  <th>Date</th>
                  <th>Organization</th>
                  <th>Position</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="sub in submissionHistoryFlat" :key="sub.key" :class="{ 'row-current': sub.id === (submission._id || submission.id) && sub.phase === 'Phase 1' }">
                  <td>{{ sub.phase }}</td>
                  <td>{{ sub.date }}</td>
                  <td>{{ sub.organization }}</td>
                  <td>{{ sub.position }}</td>
                  <td>
                    <span class="status-badge" :class="statusBadgeClass(sub.status)">{{ sub.status || 'Pending' }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { authStore } from "@/store/auth.js";
import { formatProgramme } from "@/utils/programme.js";

export default {
  name: "StudentDashboard",
  data() {
    return {
      logoUrl: '/hkbu-logo.png',
      authStore,
      loading: true,
      submission: null,   // the student's most recent active submission
      allSubmissions: [], // all submissions for history
    };
  },
  computed: {
    userHeaderText() {
      const displayName = this.submission?.studentName || authStore.name || authStore.email || 'User';
      const displayId = authStore.userId || this.submission?.studentId;
      return displayId ? `${displayName} (${displayId})` : displayName;
    },
    normalizedStatus() {
      return this.submission?.status || 'Pending';
    },
    statusMessage() {
      if (!this.submission) return '';
      const s = this.normalizedStatus;
      if (s === 'Approved') return 'Your application has been approved!';
      if (s === 'Rejected') return 'Your application has been rejected.';
      return 'Your application is under review.';
    },
    teacherStatusText() {
      const a = this.submission?.teacherApproval;
      if (a === 'approved') return 'Approved';
      if (a === 'rejected') return 'Rejected';
      return 'Pending';
    },
    teacherStatusClass() {
      const a = this.submission?.teacherApproval;
      if (a === 'approved') return 'status-approved';
      if (a === 'rejected') return 'status-rejected';
      return 'status-pending';
    },
    phase2StatusMessage() {
      const p2 = this.submission?.phase2Status;
      if (!p2 || p2 === 'Not Started') return 'Ready to submit';
      if (p2 === 'Submitted') return 'Under review by Programme Office';
      if (p2 === 'Approved') return 'Your agreement has been approved!';
      if (p2 === 'Rejected') return 'Your agreement was rejected';
      return 'Pending';
    },
    submissionHistoryFlat() {
      const flatHistory = [];
      
      // Add all Phase 1 submissions
      for (const sub of this.allSubmissions) {
        flatHistory.push({
          key: `phase1-${sub._id || sub.id}`,
          id: sub._id || sub.id,
          phase: 'Phase 1',
          date: this.formatDate(sub.submittedAt),
          organization: sub.organization,
          position: sub.position,
          status: sub.status,
        });
        
        // Add Phase 2 if it has been submitted
        if (sub.phase2Status && sub.phase2Status !== 'Not Started') {
          flatHistory.push({
            key: `phase2-${sub._id || sub.id}`,
            id: sub._id || sub.id,
            phase: 'Phase 2',
            date: this.formatDate(sub.phase2SubmittedAt || sub.submittedAt),
            organization: sub.organization,
            position: sub.position,
            status: sub.phase2Status,
          });
        }
      }
      
      // Sort by status (rejected first, approved second, pending last), then by date descending
      return flatHistory.sort((a, b) => {
        const statusOrder = { 'Rejected': 0, 'Approved': 1, 'Pending': 2 };
        const statusA = statusOrder[a.status] ?? 3;
        const statusB = statusOrder[b.status] ?? 3;
        
        if (statusA !== statusB) {
          return statusA - statusB; // Sort by status priority
        }
        return new Date(b.date) - new Date(a.date); // Then by date descending (newest first)
      });
    },
    summaryRows() {
      if (!this.submission) return [];
      const s = this.submission;
      return [
        { label: 'Student ID',       value: authStore.userId || s.studentId },
        { label: 'Programme',        value: formatProgramme(s.programme) },
        { label: 'Organization',     value: s.organization },
        { label: 'Position',         value: s.position },
        { label: 'Duration',         value: s.duration },
        { label: 'Hours / Week',     value: s.hoursPerWeek },
        { label: 'Supervisor',       value: s.supervisorName },
        { label: 'Supervisor Email', value: s.supervisorEmail },
        { label: 'Start Date',       value: s.startDate },
        { label: 'End Date',         value: s.endDate },
        { label: 'Submitted',        value: s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : '' },
      ];
    },
    steps() {
      const status = this.submission?.status;
      const phase2Status = this.submission?.phase2Status;
      return [
        {
          number: '1',
          title: 'Step 1: Application Submitted',
          completed: !!this.submission,
          active: !this.submission,
          route: '/submission-form',
        },
        {
          number: '2',
          title: 'Step 2: Under Review (Phase 1)',
          completed: status === 'Approved' || status === 'Rejected',
          active: status === 'Pending',
          route: null,
        },
        {
          number: '3',
          title: 'Step 3: Submit Agreement (Phase 2)',
          completed: phase2Status && phase2Status !== 'Not Started',
          active: status === 'Approved' && (!phase2Status || phase2Status === 'Not Started'),
          route: status === 'Approved' ? '/student-phase2-contract' : null,
        },
        {
          number: '4',
          title: 'Step 4: Agreement Review (Phase 2)',
          completed: phase2Status === 'Approved' || phase2Status === 'Rejected',
          active: phase2Status === 'Submitted',
          route: null,
        },
        {
          number: '5',
          title: 'Step 5: Complete',
          completed: phase2Status === 'Approved',
          active: false,
          route: null,
        },
      ];
    },
  },
  async created() {
    await this.loadSubmission();
  },
  methods: {
    async loadSubmission() {
      this.loading = true;
      try {
        const email = authStore.email;
        if (!email) { this.loading = false; return; }

        // Pass email as server-side filter (avoids pagination issues + Cosmos sort error)
        const url = createApiUrl(`/api/submissions?email=${encodeURIComponent(email)}&limit=50`);
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch');
        const body = await res.json();
        const list = Array.isArray(body) ? body : (body.data || []);
        
        this.allSubmissions = list;
        
        if (list.length > 0) {
          // Find the most recent non-rejected submission, or latest if all rejected
          let activeSubmission = list.find(s => s.status !== 'Rejected');
          if (!activeSubmission) {
            activeSubmission = list[0]; // Latest submission (even if rejected)
          }

          // The submissions list already contains fields needed by this dashboard.
          this.submission = activeSubmission;
        }
      } catch (err) {
        console.error('[StudentDashboard] load error:', err);
      } finally {
        this.loading = false;
      }
    },
    handleStepClick(step) {
      if (step.active && step.route) {
        this.$router.push(step.route);
      }
    },
    resubmitApplication() {
      // Navigate to submission form with previous data for resubmission
      this.$router.push({
        path: '/submission-form',
        query: {
          resubmit: 'true',
          previousId: this.submission._id || this.submission.id
        }
      });
    },
    formatDate(dateStr) {
      if (!dateStr) return '—';
      return new Date(dateStr).toLocaleDateString();
    },
    statusBadgeClass(status) {
      const safeStatus = String(status || 'Pending').toLowerCase().replace(/\s+/g, '-');
      return `status-${safeStatus}`;
    },
    logout() {
      if (confirm('Are you sure you want to logout?')) {
        authStore.logout();
        this.$router.push('/login');
      }
    },
  },
};
</script>

<style scoped>
/* ── Page base ────────────────────────────────────────────────────────── */
.po-page {
  min-height: 100vh;
  background: #f0f2f5;
}

/* ── Top navigation ───────────────────────────────────────────────────── */
.top-nav {
  background: #fff;
  border-bottom: 1px solid var(--color-border);
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  position: sticky;
  top: 0;
  z-index: 50;
}
.top-nav-inner {
  max-width: 1280px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--spacing-lg);
  height: 56px;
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
  color: var(--color-foreground);
  letter-spacing: -0.02em;
}
.nav-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.nav-user-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #555;
  padding: 6px 12px;
}
.nav-link {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  color: #555;
  transition: background 0.15s;
}
.nav-link:hover { background: #f5f5f5; }
.nav-link-logout:hover { background: #fef2f2; color: #dc2626; }
.nav-link-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

/* ── Dashboard container ──────────────────────────────────────────────── */
.dashboard-container {
  max-width: 900px;
  margin: 0 auto;
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* ── Page heading ─────────────────────────────────────────────────────── */
.page-heading { margin-bottom: 4px; }
.page-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-foreground);
  margin: 0;
}
.page-subtitle {
  font-size: 14px;
  color: #666;
  margin: 4px 0 0;
}

/* ── Loading ──────────────────────────────────────────────────────────── */
.loading-card {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 48px;
  color: #666;
  font-size: 14px;
}
.spinner {
  width: 24px;
  height: 24px;
  color: var(--color-primary);
}

/* ── Section cards ────────────────────────────────────────────────────── */
.section-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
  padding: 20px 24px;
}

/* ── Empty state ──────────────────────────────────────────────────────── */
.empty-state-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 48px 24px;
}
.empty-icon {
  width: 48px;
  height: 48px;
  color: #aaa;
}
.empty-text {
  font-size: 15px;
  color: #666;
}

/* ── Buttons ──────────────────────────────────────────────────────────── */
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--color-primary);
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.15s;
}
.btn-primary:hover { opacity: 0.88; }
.btn-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

/* ── Rejection alert ──────────────────────────────────────────────────── */
.rejection-alert {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-left: 4px solid #dc2626;
  border-radius: 8px;
  padding: 20px 24px;
}
.rejection-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #991b1b;
  margin-bottom: 6px;
}
.rejection-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}
.rejection-reason {
  font-size: 13px;
  color: #991b1b;
  margin-bottom: 14px;
}
.btn-resubmit {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #dc2626;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}
.btn-resubmit:hover { background: #b91c1c; }
.rejection-note {
  font-size: 12px;
  color: #666;
  margin-top: 10px;
}

/* ── Status overview ──────────────────────────────────────────────────── */
.status-overview {
  border-left: 4px solid var(--color-primary);
}
.status-overview-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
}
.status-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-primary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.status-message {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-foreground);
  margin-top: 4px;
}
.status-meta {
  font-size: 13px;
  color: #666;
  margin-top: 4px;
}

/* ── Section headers / titles ─────────────────────────────────────────── */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: var(--color-foreground);
  margin-bottom: 12px;
}
.section-icon {
  width: 18px;
  height: 18px;
  color: var(--color-primary);
  flex-shrink: 0;
}
.section-body {
  font-size: 13px;
  color: #555;
  margin-top: 8px;
}
.muted-text {
  font-style: italic;
  color: #999;
}

/* ── Teacher status badge ─────────────────────────────────────────────── */
.teacher-status {
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 16px;
  font-size: 12px;
  white-space: nowrap;
}
.status-approved { background: #dcfce7; color: #166534; }
.status-rejected { background: #fef2f2; color: #991b1b; }
.status-pending  { background: #fef9c3; color: #854d0e; }

/* ── Status badges ────────────────────────────────────────────────────── */
.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.status-pending   { background: #fef9c3; color: #854d0e; }
.status-approved  { background: #dcfce7; color: #166534; }
.status-rejected  { background: #fef2f2; color: #991b1b; }
.status-submitted { background: #dbeafe; color: #1e40af; }
.status-not-started { background: #f3f4f6; color: #6b7280; }

/* ── Details table ────────────────────────────────────────────────────── */
.details-table-wrap { overflow-x: auto; }
.details-table {
  width: 100%;
  border-collapse: collapse;
}
.details-table tr:not(:last-child) {
  border-bottom: 1px solid #f3f4f6;
}
.detail-label {
  padding: 8px 12px 8px 0;
  font-size: 13px;
  font-weight: 500;
  color: #666;
  width: 180px;
  white-space: nowrap;
}
.detail-value {
  padding: 8px 0;
  font-size: 13px;
  color: var(--color-foreground);
}

/* ── Phase 2 card ─────────────────────────────────────────────────────── */
.phase2-card {
  border-left: 4px solid var(--color-primary);
  background: linear-gradient(135deg, #f0f8ff 0%, #fff 100%);
}
.phase2-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.phase2-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-primary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.phase2-status-msg {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-foreground);
  margin-top: 4px;
}
.phase2-body {
  font-size: 13px;
  color: #666;
  margin-bottom: 14px;
}
.phase2-info {
  font-size: 13px;
  color: #666;
}
.phase2-feedback {
  margin-top: 8px;
  padding: 10px;
  background: #f9fafb;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
}

/* ── Progress steps ───────────────────────────────────────────────────── */
.steps-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.step-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  transition: background 0.15s;
}
.step-active {
  background: #eef2ff;
}
.check-icon {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: #d1d5db;
  flex-shrink: 0;
}
.icon-completed {
  background: #16a34a;
}
.icon-current {
  background: var(--color-primary);
}
.check-svg {
  width: 14px;
  height: 14px;
}
.step-label {
  font-size: 13px;
  color: #555;
}
.step-label-active {
  font-weight: 600;
  color: var(--color-primary);
  cursor: pointer;
}
.step-label-completed {
  color: #16a34a;
}

/* ── Data table (history) ─────────────────────────────────────────────── */
.table-wrap {
  overflow-x: auto;
  margin-top: 4px;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th {
  text-align: left;
  padding: 10px 12px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #666;
  border-bottom: 2px solid #e5e7eb;
}
.data-table td {
  padding: 10px 12px;
  border-bottom: 1px solid #f3f4f6;
  color: var(--color-foreground);
}
.data-table tbody tr:hover {
  background: #f9fafb;
}
.row-current {
  background: #eff6ff !important;
}

/* ── Responsive ───────────────────────────────────────────────────────── */
@media (max-width: 640px) {
  .top-nav-inner { padding: 0 12px; }
  .nav-title { display: none; }
  .dashboard-container { padding: 16px; }
  .detail-label { width: 140px; }
  .status-overview-top { flex-direction: column; }
  .phase2-header { flex-direction: column; align-items: flex-start; gap: 8px; }
}
</style>
