<template>
  <div class="dashboard-container">
    <!-- Header -->
    <div class="header-bar">
      <div class="flex-column">
        <div style="color: var(--color-foreground); font-size: 20px; font-weight: 600">
          My Internship Submission
        </div>
      </div>
      <div style="color: var(--color-foreground-secondary); font-size: 13px; display: flex; align-items: center; gap: 8px">
        <span>{{ userHeaderText }}</span>
        <span
          style="cursor: pointer; margin-left: 20px; color: var(--color-primary)"
          @click="logout"
          >Logout</span
        >
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" style="padding: 40px; text-align: center; color: var(--color-foreground-secondary)">
      Loading your submission…
    </div>

    <!-- No Submission -->
    <div v-else-if="!submission" class="status-card" style="align-items: center; gap: var(--spacing-md)">
      <div style="font-size: 14px; color: var(--color-foreground-secondary)">You have not submitted an internship application yet.</div>
      <button class="btn-review" style="width: 180px" @click="$router.push('/submission-form')">Start Application</button>
    </div>

    <!-- Submission exists -->
    <template v-else>
      <!-- Rejection Alert -->
      <div v-if="submission.status === 'Rejected'" class="rejection-alert">
        <div style="font-weight: 600; margin-bottom: 4px">⚠ Your application was Rejected</div>
        <div style="font-size: 13px; margin-bottom: 12px">{{ submission.teacherMessage || 'No reason provided.' }}</div>
        <button class="btn-resubmit" @click="resubmitApplication">
          📝 Submit New Application
        </button>
        <div style="font-size: 11px; color: var(--color-foreground-secondary); margin-top: 8px">
          Note: A new submission will be created. Your previous rejected submission will be kept for records.
        </div>
      </div>

      <!-- Status Card -->
      <div class="status-card">
        <div style="color: var(--color-primary); font-size: 12px; font-weight: 500">Current Status</div>
        <div style="display: flex; align-items: center; gap: 12px">
          <div style="color: var(--color-primary); font-size: 16px; font-weight: 600">{{ statusMessage }}</div>
          <span class="status-badge" :class="statusBadgeClass(submission.status)">{{ normalizedStatus }}</span>
        </div>
        <div style="font-size: 12px; color: var(--color-foreground-secondary)">
          Academic Year: {{ submission.academicYear || '—' }}
          <span v-if="submission.organization"> &nbsp;|&nbsp; {{ submission.organization }}</span>
        </div>
      </div>

      <!-- PO Note -->
      <div class="teacher-info-card">
        <div style="display: flex; justify-content: space-between; align-items: center">
          <div style="font-size: 14px; font-weight: 600; color: var(--color-foreground)">Programme Office Note</div>
          <div :class="['teacher-status', teacherStatusClass]">{{ teacherStatusText }}</div>
        </div>
        <div style="margin-top: 8px; color: var(--color-foreground-secondary); font-size: 13px">
          <div v-if="submission.teacherMessage">{{ submission.teacherMessage }}</div>
          <div v-else style="font-style: italic">No message from the Programme Office yet.</div>
        </div>
      </div>

      <!-- Submission Details Table -->
      <div class="teacher-info-card">
        <div style="font-size: 14px; font-weight: 600; color: var(--color-foreground); margin-bottom: 12px">Submission Summary</div>
        <table style="width:100%; border-collapse: collapse; font-size: 13px">
          <tr v-for="row in summaryRows" :key="row.label">
            <td style="padding: 4px 8px; font-weight: 500; color: var(--color-foreground-secondary); width: 180px">{{ row.label }}</td>
            <td style="padding: 4px 8px; color: var(--color-foreground)">{{ row.value || '—' }}</td>
          </tr>
        </table>
      </div>

      <!-- Phase 2: Agreement Submission (only if Phase 1 approved) -->
      <div v-if="submission.status === 'Approved'" class="status-card" style="border-left: 4px solid var(--color-primary); background: #f0f8ff">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px">
          <div>
            <div style="color: var(--color-primary); font-size: 12px; font-weight: 500">Phase 2: Signed Agreement</div>
            <div style="color: var(--color-foreground); font-size: 16px; font-weight: 600; margin-top: 4px">{{ phase2StatusMessage }}</div>
          </div>
          <span v-if="submission.phase2Status && submission.phase2Status !== 'Not Started'" class="status-badge" :class="'status-' + submission.phase2Status.toLowerCase().replace(' ', '-')">
            {{ submission.phase2Status }}
          </span>
        </div>
        <div style="font-size: 13px; color: var(--color-foreground-secondary); margin-bottom: 12px">
          Upload your signed internship agreement document to complete Phase 2.
        </div>
        <button v-if="submission.phase2Status === 'Not Started' || submission.phase2Status === 'Rejected'" class="btn-review" @click="$router.push('/student-phase2-contract')">
          📄 {{ submission.phase2Status === 'Rejected' ? 'Resubmit Agreement' : 'Submit Agreement' }}
        </button>
        <div v-else style="font-size: 13px; color: var(--color-foreground-secondary)">
          <div v-if="submission.phase2SubmittedAt">Submitted on {{ formatDate(submission.phase2SubmittedAt) }}</div>
          <div v-if="submission.phase2Message" style="margin-top: 8px; padding: 8px; background: var(--color-background); border-radius: 4px">
            <strong>Feedback:</strong> {{ submission.phase2Message }}
          </div>
        </div>
      </div>

      <!-- Progress Steps -->
      <div class="flex-column" style="gap: var(--spacing-md)">
        <div style="color: var(--color-foreground); font-size: 14px; font-weight: 600">Form Progress</div>
        <div class="flex-column" style="gap: var(--spacing-sm)">
          <div
            v-for="(step, index) in steps"
            :key="index"
            class="step-item"
            :class="{ 'step-active': step.active }"
            @click="handleStepClick(step)"
          >
            <div class="check-icon" :class="{ 'icon-completed': step.completed, 'icon-current': step.active && !step.completed }">
              {{ step.completed ? '✓' : step.number }}
            </div>
            <div :style="{ color: 'var(--color-foreground)', fontSize: '13px', fontWeight: step.active ? '600' : '400', cursor: step.active ? 'pointer' : 'default' }">
              {{ step.title }}
            </div>
          </div>
        </div>
      </div>

      <!-- Submission History (if multiple submissions) -->
      <div v-if="allSubmissions.length > 1" class="teacher-info-card">
        <div style="font-size: 14px; font-weight: 600; color: var(--color-foreground); margin-bottom: 12px">Submission History</div>
        <table style="width:100%; border-collapse: collapse; font-size: 12px">
          <thead>
            <tr style="background: var(--color-background-secondary)">
              <th style="padding: 8px; text-align: left; border-bottom: 1px solid var(--color-border)">Phase</th>
              <th style="padding: 8px; text-align: left; border-bottom: 1px solid var(--color-border)">Date</th>
              <th style="padding: 8px; text-align: left; border-bottom: 1px solid var(--color-border)">Organization</th>
              <th style="padding: 8px; text-align: left; border-bottom: 1px solid var(--color-border)">Position</th>
              <th style="padding: 8px; text-align: center; border-bottom: 1px solid var(--color-border)">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="sub in submissionHistoryFlat" :key="sub.key" :style="{ background: sub.id === (submission._id || submission.id) && sub.phase === 'Phase 1' ? '#e3f2fd' : 'transparent' }">
              <td style="padding: 8px; border-bottom: 1px solid var(--color-border)">{{ sub.phase }}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--color-border)">{{ sub.date }}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--color-border)">{{ sub.organization }}</td>
              <td style="padding: 8px; border-bottom: 1px solid var(--color-border)">{{ sub.position }}</td>
              <td style="padding: 8px; text-align: center; border-bottom: 1px solid var(--color-border)">
                <span class="status-badge" :class="statusBadgeClass(sub.status)">{{ sub.status || 'Pending' }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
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
.dashboard-container {
  max-width: 1024px;
  margin: 0 auto;
  min-height: 100vh;
  background-color: var(--color-background);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  padding: var(--spacing-lg);
}

.header-bar {
  width: 100%;
  height: 60px;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--spacing-md);
}

.status-card {
  width: 100%;
  background-color: var(--color-primary-light);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  box-sizing: border-box;
}

.step-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
  border-radius: var(--radius-sm);
  transition: background-color 0.2s ease;
}

.step-active {
  background-color: var(--color-background-secondary);
  border-radius: var(--radius-md);
}

.check-icon {
  width: 24px;
  height: 24px;
  background-color: var(--color-primary);
  border-radius: 4px;
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  font-size: 14px;
  font-weight: 600;
  flex-shrink: 0;
}

.icon-completed {
  background-color: var(--color-success);
}

.icon-current {
  background-color: var(--color-primary);
  display: flex;
  justify-content: center;
  align-items: center;
}

.teacher-info-card {
  width: 100%;
  background-color: var(--color-background-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  box-sizing: border-box;
}
.teacher-status {
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 16px;
  font-size: 12px;
}
.status-approved {
  background-color: #e6f4ea;
  color: #137333;
  border: 1px solid #a7e1b8;
}
.status-rejected {
  background-color: #fff1f0;
  color: #a8071a;
  border: 1px solid #f5c2c2;
}
.status-pending {
  background-color: #fff7e6;
  color: #ad6f00;
  border: 1px solid #fde3a7;
}
.rejection-alert {
  width: 100%;
  background-color: #fff1f0;
  border: 1px solid #f5c2c2;
  border-left: 4px solid #a8071a;
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  color: #a8071a;
  box-sizing: border-box;
}
.status-badge {
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}
.status-pending  { background: #fff7e6; color: #ad6f00; border: 1px solid #fde3a7; }
.status-approved { background: #e6f4ea; color: #137333; border: 1px solid #a7e1b8; }
.status-rejected { background: #fff1f0; color: #a8071a; border: 1px solid #f5c2c2; }
.btn-review {
  background-color: var(--color-primary);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
}
.btn-review:hover { opacity: 0.85; }
.btn-resubmit {
  background-color: #1976d2;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}
.btn-resubmit:hover { background-color: #1565c0; }
</style>
