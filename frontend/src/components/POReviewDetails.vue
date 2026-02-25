<template>
  <div class="review-page">
    <div class="header">
      <div style="font-size: 18px; font-weight: 600">
        Review: {{ submission.studentName }} - {{ submission.organization }}
      </div>
      <a class="back-link" @click="goBack">← Back to Queue</a>
    </div>

    <div class="flex-column" style="gap: var(--spacing-lg)">
      <!-- Validation Section -->
      <div class="section-card">
        <div style="font-size: 14px; font-weight: 600">
          Validation Checklist
        </div>

        <div
          v-for="(item, index) in validationChecklist"
          :key="index"
          class="validation-item"
        >
          <div class="check-box">✓</div>
          <div style="font-size: 12px">{{ item }}</div>
        </div>
      </div>

      <!-- Submission Info -->
      <div class="section-card">
        <div style="font-size: 14px; font-weight: 600">
          Submission Information
        </div>

        <div class="info-row">
          <div class="info-field">
            <div class="info-label">Student</div>
            <div class="info-value">
              {{ submission.studentName }} ({{ submission.studentId }})
            </div>
          </div>
          <div class="info-field">
            <div class="info-label">Organization</div>
            <div class="info-value">{{ submission.organization }}</div>
          </div>
        </div>

        <div class="info-row">
          <div class="info-field">
            <div class="info-label">Position</div>
            <div class="info-value">{{ submission.position }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Duration</div>
            <div class="info-value">{{ submission.duration }}</div>
          </div>
        </div>
      </div>

      <!-- Feedback -->
      <div class="section-card">
        <div style="font-size: 13px; font-weight: 500">
          PO Feedback (if rejecting)
        </div>
        <textarea
          v-model="feedback"
          style="
            width: 100%;
            height: 80px;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-md);
            padding: 8px;
            resize: none;
          "
        >
        </textarea>
      </div>

      <!-- Actions -->
      <div class="action-row">
        <button class="btn-reject" @click="rejectSubmission">
          Reject Request
        </button>
        <button class="btn-approve" @click="approveSubmission">
          Approve Request
        </button>

        <div
          style="
            display: flex;
            gap: 8px;
            align-items: center;
            margin-left: 12px;
          "
        >
          <label style="font-size: 13px; margin-right: 6px">PO Decision</label>
          <select v-model="poDecision" style="height: 34px; border-radius: 6px">
            <option value="pending">Pending</option>
            <option value="approved">Allowed</option>
            <option value="rejected">Not Allowed</option>
          </select>
          <input
            v-model="poMessage"
            placeholder="Feedback / Message"
            style="height: 34px; padding: 6px; border-radius: 6px"
          />
          <button class="btn-submit" @click="saveDecision">Save</button>
        </div>

        <button class="btn-reset" @click="exportCSV">Export CSV</button>
        <button class="btn-reset" @click="exportPDF">Export PDF</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "POReviewDetails",
  data() {
    return {
      feedback: "",
      validationChecklist: [
        "Internship aligns with HSWB3005 objectives",
        "Sufficient detail for academic assessment",
        "Start date confirmed - not started yet",
      ],
      submission: {
        studentName: "John Doe",
        studentId: "S1234567",
        organization: "Tech Corp Ltd",
        position: "Software Engineer Intern",
        duration: "June - August 2024",
      },
      poDecision: "pending",
      poMessage: "",
    };
  },
  created() {
    // load submission by id from route if available
    const id = this.$route.params.id || "1";
    fetch(createApiUrl(`/api/submission/${id}`))
      .then((r) => r.json())
      .then((data) => {
        if (data && data.id) {
          this.submission = data;
          this.validationChecklist =
            data.validationChecklist || this.validationChecklist;
          this.feedback = data.poFeedback || this.feedback;
          this.poDecision = data.teacherApproval || "pending";
          this.poMessage = data.teacherMessage || "";
        }
      })
      .catch(() => {});
  },
  methods: {
    approveSubmission() {
      alert("Submission approved!");
      this.$router.push("/po-dashboard");
    },
    rejectSubmission() {
      if (!this.feedback) {
        alert("Please provide feedback before rejecting");
        return;
      }
      alert("Submission rejected with feedback");
      this.$router.push("/po-dashboard");
    },
    goBack() {
      this.$router.push("/po-dashboard");
    },
    exportCSV() {
      const rows = [
        ["Student Name", this.submission.studentName],
        ["Student ID", this.submission.studentId],
        ["Organization", this.submission.organization],
        ["Position", this.submission.position],
        ["Duration", this.submission.duration],
      ];

      // include validation checklist and feedback
      rows.push(["Validation Checklist", this.validationChecklist.join(" | ")]);
      rows.push(["PO Feedback", this.feedback || ""]);

      const csvContent = rows
        .map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","),
        )
        .join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const filename = `submission_${this.submission.studentId || "unknown"}.csv`;
      a.setAttribute("download", filename);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    exportPDF() {
      const html = `
                <html>
                <head>
                    <meta charset="utf-8" />
                    <title>Submission - ${this.submission.studentName}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
                        h1 { font-size: 20px; margin-bottom: 8px; }
                        .section { margin-bottom: 12px; }
                        .label { font-weight: 600; }
                    </style>
                </head>
                <body>
                    <h1>Submission Review</h1>
                    <div class="section"><span class="label">Student:</span> ${this.escapeHtml(this.submission.studentName)} (${this.escapeHtml(this.submission.studentId)})</div>
                    <div class="section"><span class="label">Organization:</span> ${this.escapeHtml(this.submission.organization)}</div>
                    <div class="section"><span class="label">Position:</span> ${this.escapeHtml(this.submission.position)}</div>
                    <div class="section"><span class="label">Duration:</span> ${this.escapeHtml(this.submission.duration)}</div>
                    <div class="section"><span class="label">Validation Checklist:</span><div>${this.validationChecklist.map((i) => this.escapeHtml(i)).join("<br/>")}</div></div>
                    <div class="section"><span class="label">PO Feedback:</span><div>${this.escapeHtml(this.feedback)}</div></div>
                </body>
                </html>
            `;

      const win = window.open("", "_blank");
      if (!win) {
        alert("Please allow popups to export PDF");
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
      setTimeout(() => {
        win.focus();
        win.print();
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
    async saveDecision() {
      const id = this.submission.id || this.$route.params.id || "1";
      try {
        const resp = await fetch(
          createApiUrl(`/api/submission/${id}/approval`),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              approval: this.poDecision,
              message: this.poMessage,
            }),
          },
        );
        const data = await resp.json();
        if (data && data.success) {
          alert("Decision saved");
        } else {
          alert("Failed to save decision");
        }
      } catch (err) {
        console.error(err);
        alert("Network error saving decision");
      }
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
  align-items: center;
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--spacing-md);
}

.back-link {
  color: var(--color-primary);
  font-size: 12px;
  text-decoration: none;
  cursor: pointer;
}

.back-link:hover {
  opacity: 0.8;
}

.section-card {
  background-color: var(--color-background-secondary);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.validation-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.check-box {
  width: 20px;
  height: 20px;
  background-color: var(--color-success);
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  font-size: 14px;
  border-radius: 4px;
  flex-shrink: 0;
}

.info-row {
  display: flex;
  gap: var(--spacing-xl);
}

.info-field {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.info-label {
  font-size: 11px;
  color: var(--color-foreground-secondary);
  font-weight: 500;
}

.info-value {
  font-size: 13px;
  color: var(--color-foreground);
  font-weight: 600;
}

.action-row {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-md);
}

.btn-reject {
  width: 140px;
  height: 44px;
  background-color: var(--color-error-light);
  border: 1px solid var(--color-error);
  color: var(--color-error);
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
}

.btn-reject:hover {
  opacity: 0.9;
}

.btn-approve {
  width: 140px;
  height: 44px;
  background-color: var(--color-success);
  border: none;
  color: white;
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
}

.btn-approve:hover {
  opacity: 0.9;
}
</style>
