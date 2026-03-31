<template>
  <div class="review-page">
    <div class="header">
      <div>
        <div style="font-size: 18px; font-weight: 600">
          Review: {{ submission.studentName }} — {{ submission.organization }}
        </div>
        <div style="font-size: 12px; color: var(--color-foreground-secondary); margin-top: 4px">
          Submitted {{ formatDate(submission.submittedAt) }}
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
        <div style="font-size: 13px; font-weight: 600">Current Status</div>
        <span class="status-badge" :class="'status-' + (submission.status || 'Pending').toLowerCase()">
          {{ submission.status || 'Pending' }}
        </span>
      </div>

      <!-- Section 1: Student Details -->
      <div class="section-card">
        <div class="section-title">Student Details</div>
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
            <div class="info-label">Programme</div>
            <div class="info-value">{{ displayProgramme(submission.programme) || '—' }}</div>
          </div>
        </div>
      </div>

      <!-- Section 2: Internship Details -->
      <div class="section-card">
        <div class="section-title">Internship Details</div>
        <div class="info-grid">
          <div class="info-field">
            <div class="info-label">Organization</div>
            <div class="info-value">{{ submission.organization }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Website</div>
            <div class="info-value">
              <a v-if="submission.website" :href="'//' + submission.website" target="_blank" style="color: var(--color-primary)">{{ submission.website }}</a>
              <span v-else>—</span>
            </div>
          </div>
          <div class="info-field">
            <div class="info-label">Position Title</div>
            <div class="info-value">{{ submission.position }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Duration</div>
            <div class="info-value">{{ submission.duration || '—' }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Hours per Week</div>
            <div class="info-value">{{ submission.hoursPerWeek || '—' }}</div>
          </div>
        </div>
      </div>

      <!-- Section 3: Supervisor Details -->
      <div class="section-card">
        <div class="section-title">Supervisor Details</div>
        <div class="info-grid">
          <div class="info-field">
            <div class="info-label">Supervisor Name</div>
            <div class="info-value">{{ submission.supervisorName || '—' }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Email</div>
            <div class="info-value">{{ submission.supervisorEmail || '—' }}</div>
          </div>
          <div class="info-field">
            <div class="info-label">Phone</div>
            <div class="info-value">{{ submission.supervisorPhone || '—' }}</div>
          </div>
        </div>
      </div>

      <!-- Section 4: Description & Declarations -->
      <div class="section-card">
        <div class="section-title">Internship Description</div>
        <div class="description-box">{{ submission.description || '—' }}</div>
        <div style="display: flex; gap: var(--spacing-xl); margin-top: var(--spacing-sm)">
          <div class="declaration-item">
            <div class="check-box" :class="submission.confirmNotStarted ? 'check-yes' : 'check-no'">
              {{ submission.confirmNotStarted ? '✓' : '✗' }}
            </div>
            <div style="font-size: 12px">Confirmed not yet started (Q12)</div>
          </div>
          <div class="declaration-item">
            <div class="check-box" :class="submission.confirmCompliance ? 'check-yes' : 'check-no'">
              {{ submission.confirmCompliance ? '✓' : '✗' }}
            </div>
            <div style="font-size: 12px">Confirmed compliance with guidelines (Q13)</div>
          </div>
        </div>
      </div>

      <!-- Section 5: Uploaded File -->
      <div class="section-card" v-if="submission.uploadedFile">
        <div class="section-title">Supporting Document</div>
        <a :href="supportingFileDownloadUrl()" target="_blank" style="color: var(--color-primary); font-size: 13px">
          📎 {{ displayFileName(submission.uploadedFile) }}
        </a>
      </div>

      <!-- Section 6: PO Decision -->
      <div class="section-card">
        <div class="section-title">Programme Officer Decision</div>

        <div v-if="submission.teacherMessage" style="margin-bottom: var(--spacing-md)">
          <div class="info-label">Previous Feedback</div>
          <div class="description-box" style="color: var(--color-foreground-secondary)">{{ submission.teacherMessage }}</div>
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
          <button
            class="btn-decision btn-pending"
            :class="poDecision === 'pending' ? 'btn-pending-active' : ''"
            @click="poDecision = 'pending'">
            ⏳ Pending
          </button>
        </div>

        <div style="font-size: 13px; font-weight: 500; margin-bottom: 6px">
          Feedback / Message <span v-if="poDecision === 'rejected'" style="color: var(--color-error)">*</span>
        </div>
        <textarea
          v-model="poMessage"
          placeholder="Enter feedback for the student (required when rejecting)"
          style="width: 100%; height: 80px; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 8px; resize: none; font-size: 13px; box-sizing: border-box"
        ></textarea>

        <div v-if="saveError" style="color: var(--color-error); font-size: 12px; margin-top: 4px">{{ saveError }}</div>
        <div v-if="saveSuccess" style="color: var(--color-success); font-size: 12px; margin-top: 4px">Decision saved successfully.</div>

        <div class="action-row" style="margin-top: var(--spacing-md)">
          <button class="btn-reset" @click="exportCSV">📊 Export CSV</button>
          <button class="btn-reset" @click="exportPDF">📄 Export PDF</button>
          <button class="btn-save" @click="saveDecision" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save Decision' }}
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { formatProgramme } from "@/utils/programme.js";
import { authStore } from "@/store/auth.js";

export default {
  name: "POReviewDetails",
  data() {
    return {
      loading: true,
      saving: false,
      saveError: "",
      saveSuccess: false,
      submission: {},
      poDecision: "pending",
      poMessage: "",
    };
  },
  created() {
    const id = this.$route.params.id;
    if (!id) { this.loading = false; return; }
    fetch(createApiUrl(`/api/submission/${id}`))
      .then((r) => r.json())
      .then((data) => {
        if (data && data.id) {
          this.submission = data;
          this.poDecision = data.teacherApproval || "pending";
          this.poMessage  = data.teacherMessage  || "";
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
    supportingFileDownloadUrl() {
      const id = this.submission.id || this.$route.params.id;
      return id ? createApiUrl(`/api/submission/${id}/download/supporting-file`) : '#';
    },
    displayFileName(fileRef) {
      if (!fileRef) return 'uploaded-file';
      return fileRef.startsWith('azure:') ? fileRef.slice('azure:'.length) : fileRef;
    },
    goBack() {
      this.$router.push("/po-dashboard");
    },
    displayProgramme(programme) {
      return formatProgramme(programme);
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
        const reviewerName = authStore.name || 'Programme Officer';
        const reviewerEmail = authStore.email || '';
        const reviewerUserId = authStore.userId || '';
        const resp = await fetch(createApiUrl(`/api/submission/${id}/approval`), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            approval: this.poDecision, 
            message: this.poMessage, 
            reviewerName,
            reviewerEmail,
            reviewerUserId,
          }),
        });
        const data = await resp.json();
        if (data && data.success) {
          this.submission.status = data.submission.status;
          this.submission.teacherApproval = this.poDecision;
          this.submission.teacherMessage  = this.poMessage;
          // Update reviewer info in local state
          this.submission.reviewedBy = data.submission.reviewedBy;
          this.submission.reviewedAt = data.submission.reviewedAt;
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
    exportCSV() {
      const s = this.submission;
      const rows = [
        ["Student Name",    s.studentName   || ""],
        ["Student ID",      s.studentId     || ""],
        ["Programme",       this.displayProgramme(s.programme) || ""],
        ["Organization",    s.organization  || ""],
        ["Website",         s.website       || ""],
        ["Position",        s.position      || ""],
        ["Duration",        s.duration      || ""],
        ["Hours/Week",      s.hoursPerWeek  || ""],
        ["Supervisor",      s.supervisorName  || ""],
        ["Supervisor Email",s.supervisorEmail || ""],
        ["Supervisor Phone",s.supervisorPhone || ""],
        ["Description",     s.description   || ""],
        ["Not Started",     s.confirmNotStarted ? "Yes" : "No"],
        ["Compliance",      s.confirmCompliance ? "Yes" : "No"],
        ["Status",          s.status        || "Pending"],
        ["PO Decision",     this.poDecision || "pending"],
        ["PO Feedback",     this.poMessage  || ""],
      ];
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url;
      a.setAttribute("download", `submission_${s.studentId || "unknown"}.csv`);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    exportPDF() {
      const s = this.submission;
      const esc = (str) => String(str || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      const html = `<html><head><meta charset="utf-8"/><title>Submission - ${esc(s.studentName)}</title>
        <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:20px}h2{font-size:14px;margin:16px 0 4px;color:#555;border-bottom:1px solid #ddd;padding-bottom:4px}.row{display:flex;gap:32px;margin-bottom:8px}.field{flex:1}.label{font-size:11px;color:#666;font-weight:600;text-transform:uppercase}.value{font-size:13px;margin-top:2px}.desc{background:#f5f5f5;padding:10px;border-radius:4px;font-size:13px;white-space:pre-wrap}</style>
        </head><body>
        <h1>Internship Application Review</h1>
        <h2>Student Details</h2>
        <div class="row"><div class="field"><div class="label">Name</div><div class="value">${esc(s.studentName)}</div></div><div class="field"><div class="label">Student ID</div><div class="value">${esc(s.studentId)}</div></div><div class="field"><div class="label">Programme</div><div class="value">${esc(this.displayProgramme(s.programme))}</div></div></div>
        <h2>Internship Details</h2>
        <div class="row"><div class="field"><div class="label">Organization</div><div class="value">${esc(s.organization)}</div></div><div class="field"><div class="label">Position</div><div class="value">${esc(s.position)}</div></div></div>
        <div class="row"><div class="field"><div class="label">Duration</div><div class="value">${esc(s.duration)}</div></div><div class="field"><div class="label">Hours/Week</div><div class="value">${esc(s.hoursPerWeek)}</div></div><div class="field"><div class="label">Website</div><div class="value">${esc(s.website)}</div></div></div>
        <h2>Supervisor</h2>
        <div class="row"><div class="field"><div class="label">Name</div><div class="value">${esc(s.supervisorName)}</div></div><div class="field"><div class="label">Email</div><div class="value">${esc(s.supervisorEmail)}</div></div><div class="field"><div class="label">Phone</div><div class="value">${esc(s.supervisorPhone)}</div></div></div>
        <h2>Description</h2><div class="desc">${esc(s.description)}</div>
        <h2>Declarations</h2>
        <div class="row"><div class="field"><div class="label">Not started (Q12)</div><div class="value">${s.confirmNotStarted?"✓ Yes":"✗ No"}</div></div><div class="field"><div class="label">Compliance (Q13)</div><div class="value">${s.confirmCompliance?"✓ Yes":"✗ No"}</div></div></div>
        <h2>PO Decision</h2>
        <div class="row"><div class="field"><div class="label">Decision</div><div class="value">${esc(this.poDecision)}</div></div></div>
        <div class="desc">${esc(this.poMessage)}</div>
        </body></html>`;
      const win = window.open("", "_blank");
      if (!win) { alert("Please allow popups to export PDF"); return; }
      win.document.write(html);
      win.document.close();
      setTimeout(() => { win.focus(); win.print(); }, 500);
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
  padding-bottom: var(--spacing-xs);
  border-bottom: 1px solid var(--color-border);
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: var(--spacing-md);
}

.info-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 11px;
  color: var(--color-foreground-secondary);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.info-value {
  font-size: 13px;
  color: var(--color-foreground);
  font-weight: 500;
}

.description-box {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--spacing-md);
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.declaration-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.check-box {
  width: 22px;
  height: 22px;
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
  font-size: 13px;
  border-radius: 4px;
  flex-shrink: 0;
  font-weight: 700;
}
.check-yes { background-color: var(--color-success); }
.check-no  { background-color: var(--color-error); }

.status-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  display: inline-block;
}
.status-pending  { background-color: var(--color-warning-light); color: var(--color-warning); }
.status-approved { background-color: #d4edda; color: #155724; }
.status-rejected { background-color: #f8d7da; color: #721c24; }

.action-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--spacing-md);
}

.btn-decision {
  height: 40px;
  padding: 0 20px;
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  border: 2px solid transparent;
  transition: opacity 0.15s;
}
.btn-decision:hover { opacity: 0.85; }

.btn-approve       { background: #d4edda; border-color: #28a745; color: #155724; }
.btn-approve-active{ background: #28a745; border-color: #28a745; color: white; }
.btn-reject        { background: #f8d7da; border-color: #dc3545; color: #721c24; }
.btn-reject-active { background: #dc3545; border-color: #dc3545; color: white; }
.btn-pending       { background: var(--color-warning-light); border-color: var(--color-warning); color: var(--color-warning); }
.btn-pending-active{ background: var(--color-warning); border-color: var(--color-warning); color: white; }

.btn-save {
  height: 40px;
  padding: 0 24px;
  background-color: var(--color-primary);
  border: none;
  color: white;
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
  font-size: 13px;
}
.btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-save:hover:not(:disabled) { opacity: 0.9; }

.btn-reset {
  height: 40px;
  padding: 0 16px;
  background-color: var(--color-background);
  border: 1px solid var(--color-border);
  color: var(--color-foreground);
  border-radius: var(--radius-md);
  font-size: 13px;
  cursor: pointer;
}
.btn-reset:hover { background-color: var(--color-background-secondary); }
</style>

