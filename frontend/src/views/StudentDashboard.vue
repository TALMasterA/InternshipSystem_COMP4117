<template>
  <div class="dashboard-container">
    <!-- Header -->
    <div class="header-bar">
      <div class="flex-column">
        <div
          style="
            color: var(--color-foreground);
            font-size: 20px;
            font-weight: 600;
          "
        >
          My Internship Submission
        </div>
      </div>
      <div style="color: var(--color-foreground-secondary); font-size: 13px">
        {{ studentName }} ({{ studentId }})
        <span
          style="
            cursor: pointer;
            margin-left: 20px;
            color: var(--color-primary);
          "
          @click="logout"
          >Logout</span
        >
      </div>
    </div>

    <!-- Content Area -->
    <div class="flex-column" style="gap: var(--spacing-md)">
      <!-- Status Card -->
      <div class="status-card">
        <div
          style="color: var(--color-primary); font-size: 12px; font-weight: 500"
        >
          Current Status
        </div>
        <div
          style="color: var(--color-primary); font-size: 16px; font-weight: 600"
        >
          {{ statusMessage }}
        </div>
      </div>

      <!-- Teacher Inform Box -->
      <div class="teacher-info-card">
        <div
          style="
            display: flex;
            justify-content: space-between;
            align-items: center;
          "
        >
          <div
            style="
              font-size: 14px;
              font-weight: 600;
              color: var(--color-foreground);
            "
          >
            Programme Office Note
          </div>
          <div :class="['teacher-status', teacherStatusClass]">
            {{ teacherStatusText }}
          </div>
        </div>
        <div
          style="
            margin-top: 8px;
            color: var(--color-foreground-secondary);
            font-size: 13px;
          "
        >
          <div v-if="teacherMessage">{{ teacherMessage }}</div>
          <div
            v-else
            style="font-style: italic; color: var(--color-foreground-secondary)"
          >
            No message from the Programme Office yet.
          </div>
        </div>
      </div>

      <!-- Progress Section -->
      <div class="flex-column" style="gap: var(--spacing-md)">
        <div
          style="
            color: var(--color-foreground);
            font-size: 14px;
            font-weight: 600;
          "
        >
          Form Progress
        </div>

        <div class="flex-column" style="gap: var(--spacing-sm)">
          <!-- Steps -->
          <div
            v-for="(step, index) in steps"
            :key="index"
            class="step-item"
            :class="{ 'step-active': step.active }"
            @click="handleStepClick(step)"
          >
            <div
              class="check-icon"
              :class="{
                'icon-completed': step.completed,
                'icon-current': step.active && !step.completed,
              }"
            >
              {{
                step.completed ? "✓" : step.active ? step.number : step.number
              }}
            </div>
            <div
              :style="{
                color: 'var(--color-foreground)',
                fontSize: '13px',
                fontWeight: step.active ? '600' : '400',
                cursor: step.active ? 'pointer' : 'default',
              }"
            >
              {{ step.title }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { authStore } from "@/store/auth.js";

export default {
  name: "StudentDashboard",
  data() {
    return {
      studentName: "John Doe",
      studentId: "S1234567",
      // teacherApproval: null | 'approved' | 'rejected'
      teacherApproval: null,
      teacherMessage: "",
      currentStep: 2,
      steps: [
        {
          number: "1",
          title: "Step 1: Student Details",
          completed: true,
          active: false,
          route: "/submission-form",
        },
        {
          number: "2",
          title: "Step 2: Internship Details (Current)",
          completed: false,
          active: true,
          route: "/submission-form",
        },
        {
          number: "3",
          title: "Step 3: Review & Submit",
          completed: false,
          active: false,
          route: "/review-submission",
        },
      ],
    };
  },
  computed: {
    statusMessage() {
      return `In Progress - Step ${this.currentStep} of ${this.steps.length}`;
    },
    teacherStatusText() {
      if (this.teacherApproval === "approved") return "Allowed";
      if (this.teacherApproval === "rejected") return "Not Allowed";
      return "Pending";
    },
    teacherStatusClass() {
      if (this.teacherApproval === "approved") return "status-allowed";
      if (this.teacherApproval === "rejected") return "status-rejected";
      return "status-pending";
    },
  },

  created() {
    // Try to load teacher approval/message for this student
    fetch(createApiUrl("/api/submissions"))
      .then((r) => r.json())
      .then((list) => {
        if (!Array.isArray(list)) return;
        list.forEach((item) => {
          fetch(createApiUrl(`/api/submission/${item.id}`))
            .then((r) => r.json())
            .then((detail) => {
              if (detail && detail.studentId === this.studentId) {
                this.teacherApproval = detail.teacherApproval || null;
                this.teacherMessage = detail.teacherMessage || "";
              }
            })
            .catch(() => {});
        });
      })
      .catch(() => {});
  },
  methods: {
    handleStepClick(step) {
      if (step.active) {
        this.$router.push(step.route);
      }
    },
    goToSubmissionForm() {
      this.$router.push("/submission-form");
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
.status-allowed {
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
</style>
