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
          <a class="nav-link" @click="goBack">
            <svg class="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
            Back to Queue
          </a>
        </div>
      </div>
    </nav>

    <div class="review-container">
      <!-- Page heading -->
      <div class="page-heading">
        <h1 class="page-title">Review Phase 2: {{ submission.studentName || submission.student }} — {{ submission.organization }}</h1>
        <p class="page-subtitle">Phase 2 Submitted {{ formatDate(submission.phase2SubmittedAt) }}</p>
      </div>

      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <span>Loading submission…</span>
      </div>

      <div v-else class="content-stack">

        <!-- Current status banner -->
        <div class="section-card status-banner">
          <div class="status-banner-label">Phase 2 Status</div>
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
              <div class="info-value">{{ submission.studentName || submission.student }}</div>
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
          <a :href="phase2DownloadUrl()" target="_blank" class="file-link">
            <svg class="file-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>
            {{ displayFileName(submission.phase2UploadedFile) }}
          </a>
          <button class="btn-download" @click="downloadPDF">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            Download PDF
          </button>
        </div>

        <!-- Section 3: PO Decision -->
        <div class="section-card">
          <div class="section-title">Programme Officer Decision</div>

          <div v-if="submission.phase2Message" class="previous-feedback">
            <div class="info-label">Previous Feedback</div>
            <div class="description-box feedback-box">{{ submission.phase2Message }}</div>
          </div>

          <div class="decision-label">Decision</div>
          <div class="decision-btns">
            <button
              class="btn-decision btn-decision-approve"
              :class="{ 'btn-decision-selected': poDecision === 'approved' }"
              @click="poDecision = 'approved'">
              <span class="btn-decision-indicator">
                <svg v-if="poDecision === 'approved'" class="indicator-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              </span>
              <span class="btn-decision-content">
                <svg class="btn-decision-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <span class="btn-decision-text">Approve</span>
                <span class="btn-decision-desc">Accept this agreement</span>
              </span>
            </button>
            <button
              class="btn-decision btn-decision-reject"
              :class="{ 'btn-decision-selected': poDecision === 'rejected' }"
              @click="poDecision = 'rejected'">
              <span class="btn-decision-indicator">
                <svg v-if="poDecision === 'rejected'" class="indicator-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              </span>
              <span class="btn-decision-content">
                <svg class="btn-decision-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                <span class="btn-decision-text">Reject</span>
                <span class="btn-decision-desc">Decline this agreement</span>
              </span>
            </button>
          </div>

          <div class="decision-label">
            Feedback / Message <span v-if="poDecision === 'rejected'" class="required-mark">*</span>
          </div>
          <textarea
            v-model="poMessage"
            class="feedback-textarea"
            placeholder="Enter feedback for the student (required when rejecting)"
          ></textarea>

          <div v-if="saveError" class="save-error">{{ saveError }}</div>
          <div v-if="saveSuccess" class="save-success">Decision saved successfully.</div>

          <div class="action-row">
            <button class="btn-export" @click="exportCSV">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
              Export CSV
            </button>
            <button class="btn-export" @click="exportPDF">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              Export PDF
            </button>
            <button class="btn-save" @click="saveDecision" :disabled="saving">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              {{ saving ? 'Saving…' : 'Save Decision' }}
            </button>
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
  name: "POReviewDetailsPhase2",
  data() {
    return {
      authStore,
      logoUrl: '/hkbu-logo.png',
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
    exportCSV() {
      const s = this.submission;
      const rows = [
        ["Student Name",    s.studentName   || ""],
        ["Student ID",      s.studentId     || ""],
        ["Organization",    s.organization  || ""],
        ["Position",        s.position      || ""],
        ["Phase 1 Status",  s.status        || "Pending"],
        ["Phase 2 Status",  s.phase2Status  || "Submitted"],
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
      const html = `<html><head><meta charset="utf-8"/><title>Phase 2 Agreement - ${esc(s.studentName)}</title>
        <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:20px}h2{font-size:14px;margin:16px 0 4px;color:#555;border-bottom:1px solid #ddd;padding-bottom:4px}.row{display:flex;gap:32px;margin-bottom:8px}.field{flex:1}.label{font-size:11px;color:#666;font-weight:600;text-transform:uppercase}.value{font-size:13px;margin-top:2px}.desc{background:#f5f5f5;padding:10px;border-radius:4px;font-size:13px;white-space:pre-wrap}</style>
        </head><body>
        <h1>Phase 2 Agreement Review</h1>
        <h2>Student & Phase 1 Details</h2>
        <div class="row"><div class="field"><div class="label">Name</div><div class="value">${esc(s.studentName)}</div></div><div class="field"><div class="label">Student ID</div><div class="value">${esc(s.studentId)}</div></div></div>
        <div class="row"><div class="field"><div class="label">Organization</div><div class="value">${esc(s.organization)}</div></div><div class="field"><div class="label">Position</div><div class="value">${esc(s.position)}</div></div></div>
        <div class="row"><div class="field"><div class="label">Phase 1 Status</div><div class="value">${esc(s.status)}</div></div><div class="field"><div class="label">Phase 1 Submitted</div><div class="value">${esc(this.formatDate(s.submittedAt))}</div></div></div>
        <h2>Phase 2 Status</h2>
        <div class="row"><div class="field"><div class="label">Status</div><div class="value">${esc(s.phase2Status)}</div></div><div class="field"><div class="label">Submitted</div><div class="value">${esc(this.formatDate(s.phase2SubmittedAt))}</div></div></div>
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
.nav-link {
  display: flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  padding: 6px 12px;
  border-radius: var(--radius-md);
  color: var(--color-primary);
  transition: all 0.15s;
  text-decoration: none;
}
.nav-link:hover { background: var(--color-background-secondary); }
.nav-link-icon { width: 16px; height: 16px; }

/* ── Review container ─────────────────────────────────────────────────── */
.review-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* ── Page heading ─────────────────────────────────────────────────────── */
.page-heading { padding: 4px 0 0; }
.page-title { font-size: 24px; font-weight: 700; color: var(--color-foreground); letter-spacing: -0.02em; }
.page-subtitle { font-size: 14px; color: var(--color-foreground-secondary); margin-top: 2px; }

/* ── Loading state ────────────────────────────────────────────────────── */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 60px 0;
  color: var(--color-foreground-secondary);
  font-size: 14px;
}
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ── Content stack ────────────────────────────────────────────────────── */
.content-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* ── Section cards ────────────────────────────────────────────────────── */
.section-card {
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-banner {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 14px 24px;
}
.status-banner-label {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-foreground);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.section-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--color-foreground);
  padding-bottom: 10px;
  border-bottom: 2px solid var(--color-border);
  letter-spacing: -0.01em;
}

/* ── Info grid ────────────────────────────────────────────────────────── */
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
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
  letter-spacing: 0.04em;
}
.info-value {
  font-size: 14px;
  color: var(--color-foreground);
  font-weight: 500;
}

/* ── Description ──────────────────────────────────────────────────────── */
.description-box {
  background: #f8fafc;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
  color: var(--color-foreground);
}

/* ── Status badges ────────────────────────────────────────────────────── */
.status-badge {
  padding: 5px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  display: inline-block;
  letter-spacing: 0.01em;
}
.status-pending   { background: #fef9c3; color: #92400e; }
.status-submitted { background: #fef9c3; color: #92400e; }
.status-approved  { background: #dcfce7; color: #166534; }
.status-rejected  { background: #fee2e2; color: #991b1b; }

/* ── File link ────────────────────────────────────────────────────────── */
.file-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  padding: 8px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: #f8fafc;
  transition: all 0.15s;
  width: fit-content;
}
.file-link:hover { background: var(--color-background-secondary); border-color: var(--color-primary); }
.file-link-icon { width: 16px; height: 16px; flex-shrink: 0; }

/* ── Download button ──────────────────────────────────────────────────── */
.btn-download {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  background-color: transparent;
  color: var(--color-primary);
  cursor: pointer;
  transition: all 0.15s;
  width: fit-content;
}
.btn-download:hover {
  background-color: var(--color-primary);
  color: #fff;
}

/* ── Previous feedback ────────────────────────────────────────────────── */
.previous-feedback { margin-bottom: 4px; }
.feedback-box { color: var(--color-foreground-secondary); }

/* ── Decision section ─────────────────────────────────────────────────── */
.decision-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-foreground);
  margin-bottom: 6px;
}
.required-mark { color: var(--color-error); }

.decision-btns {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.btn-decision {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border-radius: 12px;
  cursor: pointer;
  border: 2px solid var(--color-border);
  background: #fff;
  transition: all 0.2s ease;
  text-align: left;
}
.btn-decision:hover {
  border-color: #bbb;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  transform: translateY(-1px);
}

.btn-decision-indicator {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
  transition: all 0.2s ease;
  background: #fff;
}
.indicator-check { width: 12px; height: 12px; }

.btn-decision-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.btn-decision-icon { width: 20px; height: 20px; flex-shrink: 0; margin-bottom: 2px; }

.btn-decision-text {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
}

.btn-decision-desc {
  font-size: 11px;
  font-weight: 400;
  opacity: 0.65;
  line-height: 1.3;
}

/* Approve variant */
.btn-decision-approve { border-color: #d1d5db; }
.btn-decision-approve:hover { border-color: #86efac; background: #f0fdf4; }
.btn-decision-approve .btn-decision-icon { color: #16a34a; }
.btn-decision-approve .btn-decision-text { color: #15803d; }
.btn-decision-approve .btn-decision-desc { color: #166534; }

.btn-decision-approve.btn-decision-selected {
  border-color: #16a34a;
  background: #f0fdf4;
  box-shadow: 0 0 0 1px #16a34a, 0 2px 8px rgba(22,163,74,0.12);
}
.btn-decision-approve.btn-decision-selected .btn-decision-indicator {
  border-color: #16a34a;
  background: #16a34a;
  color: #fff;
}

/* Reject variant */
.btn-decision-reject { border-color: #d1d5db; }
.btn-decision-reject:hover { border-color: #fca5a5; background: #fef2f2; }
.btn-decision-reject .btn-decision-icon { color: #dc2626; }
.btn-decision-reject .btn-decision-text { color: #b91c1c; }
.btn-decision-reject .btn-decision-desc { color: #991b1b; }

.btn-decision-reject.btn-decision-selected {
  border-color: #dc2626;
  background: #fef2f2;
  box-shadow: 0 0 0 1px #dc2626, 0 2px 8px rgba(220,38,38,0.12);
}
.btn-decision-reject.btn-decision-selected .btn-decision-indicator {
  border-color: #dc2626;
  background: #dc2626;
  color: #fff;
}

/* ── Feedback textarea ────────────────────────────────────────────────── */
.feedback-textarea {
  width: 100%;
  height: 80px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  resize: none;
  font-size: 13px;
  font-family: inherit;
  box-sizing: border-box;
  outline: none;
  transition: all 0.15s;
  background: #fff;
}
.feedback-textarea:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(0,102,204,0.1);
}

/* ── Save messages ────────────────────────────────────────────────────── */
.save-error   { color: var(--color-error);   font-size: 12px; margin-top: 4px; }
.save-success { color: var(--color-success); font-size: 12px; margin-top: 4px; }

/* ── Action row ───────────────────────────────────────────────────────── */
.action-row {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
}

.btn-export {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 16px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-foreground);
}
.btn-icon { width: 15px; height: 15px; flex-shrink: 0; }
.btn-export:hover { transform: translateY(-1px); box-shadow: 0 2px 4px rgba(0,0,0,0.08); }

.btn-save {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 24px;
  background: var(--color-primary);
  border: none;
  color: #fff;
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.15s;
}
.btn-save:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-save:hover:not(:disabled) { background: #0055aa; box-shadow: 0 2px 4px rgba(0,102,204,0.25); }

/* ── Responsive ───────────────────────────────────────────────────────── */
@media (max-width: 640px) {
  .review-container { padding: var(--spacing-md); }
  .top-nav-inner { padding: 0 var(--spacing-md); }
  .section-card { padding: 16px; }
  .info-grid { grid-template-columns: 1fr; }
  .decision-btns { grid-template-columns: 1fr; }
  .action-row { flex-direction: column; }
  .action-row .btn-export, .action-row .btn-save { width: 100%; justify-content: center; }
}
</style>
