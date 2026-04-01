<template>
  <div class="dashboard-container">
    <!-- Header -->
    <div class="header-bar">
      <div>
        <div style="font-size: 20px; font-weight: 600">Internship Submissions – Review Queue</div>
      </div>
      <div style="font-size: 13px; color: var(--color-foreground-secondary); display: flex; gap: 16px; align-items: center">
        <span v-if="isAdmin" style="cursor: pointer; color: var(--color-primary)" @click="$router.push('/admin')">Admin Panel</span>
        <span style="cursor: pointer; color: var(--color-primary)" @click="logout">Logout</span>
      </div>
    </div>

    <!-- Tabs -->
    <div class="tabs-row">
      <div class="tab-item" :class="activeTab === 'phase1' ? 'tab-active' : 'tab-inactive'" @click="switchTab('phase1')">Phase 1: Applications</div>
      <div class="tab-item" :class="activeTab === 'phase2' ? 'tab-active' : 'tab-inactive'" @click="switchTab('phase2')">Phase 2: Contracts</div>
    </div>

    <!-- Filter Row -->
    <div class="filter-row">
      <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap">

        <!-- Search box -->
        <div style="display: flex; align-items: center; gap: 6px">
          <span style="font-size: 12px; font-weight: 500">🔍</span>
          <input
            v-model="searchKeyword"
            class="filter-input"
            placeholder="Search name, ID, org…"
            @input="onSearchInput"
          />
        </div>

        <!-- Status filter -->
        <div style="display: flex; align-items: center; gap: 6px">
          <span style="font-size: 12px; font-weight: 500">Status:</span>
          <select v-model="selectedStatus" class="filter-select" @change="fetchSubmissions(1)">
            <option value="">All</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <!-- Year filter -->
        <div style="display: flex; align-items: center; gap: 6px">
          <span style="font-size: 12px; font-weight: 500">Year:</span>
          <select v-model="selectedYear" class="filter-select" @change="fetchSubmissions(1)">
            <option value="">All Years</option>
            <option v-for="y in availableYears" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>

        <!-- Current / Past toggle -->
        <div style="display: flex; align-items: center; gap: 6px">
          <span style="font-size: 12px; font-weight: 500">Students:</span>
          <select v-model="selectedCurrent" class="filter-select" @change="fetchSubmissions(1)">
            <option value="">All</option>
            <option value="true">Current</option>
            <option value="false">Past</option>
          </select>
        </div>
      </div>

      <!-- Export buttons -->
      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
        <button class="btn-export btn-export-zip" @click="downloadZIP" :disabled="isDownloading">
          <span v-if="downloadingZIP">⏳ ZIP…</span>
          <span v-else>📦 Download All PDFs</span>
        </button>
        <button class="btn-export btn-export-pdf" @click="downloadPDF" :disabled="isDownloading">
          <span v-if="downloadingPDF">⏳ PDF</span><span v-else>📄 Bulk PDF</span>
        </button>
        <button class="btn-export btn-export-csv" @click="downloadCSV" :disabled="isDownloading">
          <span v-if="downloadingCSV">⏳ CSV</span><span v-else>📊 CSV</span>
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" style="padding: 40px; text-align: center; color: var(--color-foreground-secondary)">Loading…</div>

    <!-- Table -->
    <div v-else class="table-container">
      <div class="table-row table-header">
        <div style="width: 180px">Student</div>
        <div style="width: 100px">Year</div>
        <div style="flex: 1">Organization / Position</div>
        <div style="width: 180px">Status</div>
        <div :style="{ width: isAdmin ? '250px' : '180px', textAlign: 'right' }">Actions</div>
      </div>

      <div v-if="submissions.length === 0" style="padding: 32px; text-align: center; color: var(--color-foreground-secondary)">
        No submissions found.
      </div>

      <div
        v-for="s in submissions"
        :key="s._id || s.id"
        class="table-row table-body-row"
      >
        <div style="width: 180px">
          <div style="font-weight: 500">{{ s.studentName || s.student }}</div>
          <div style="font-size: 11px; color: var(--color-foreground-secondary)">{{ s.studentId }}</div>
        </div>
        <div style="width: 100px; font-size: 12px; color: var(--color-foreground-secondary)">{{ s.academicYear || '—' }}</div>
        <div style="flex: 1">
          <div>{{ s.organization }}</div>
          <div style="font-size: 11px; color: var(--color-foreground-secondary)">{{ s.position }}</div>
        </div>
        <div style="width: 180px">
          <span class="status-badge" :class="'status-' + (s.status || '').toLowerCase()">{{ s.status }}</span>
          <div v-if="(s.status === 'Approved' || s.status === 'Rejected') && s.reviewedByEmail" class="reviewed-by">
            by {{ s.reviewedByEmail }}
          </div>
        </div>
        <div :style="{ width: isAdmin ? '250px' : '180px', display: 'flex', gap: '6px', justifyContent: 'flex-end' }">
          <button class="btn-review" @click="goToReviewDetails(s._id || s.id)">Review</button>
          <button class="btn-dl-pdf" @click="downloadOnePDF(s._id || s.id, s.studentName)" title="Download PDF">📄</button>
          <button
            v-if="isAdmin"
            class="btn-dl-pdf"
            @click="deleteSubmission(s._id || s.id)"
            title="Delete submission"
          >🗑</button>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" style="display: flex; align-items: center; gap: 8px; justify-content: center; font-size: 13px">
      <button class="btn-page" :disabled="currentPage <= 1" @click="fetchSubmissions(currentPage - 1)">← Prev</button>
      <template v-for="p in pageRange" :key="p">
        <button class="btn-page" :class="{ 'btn-page-active': p === currentPage }" @click="fetchSubmissions(p)">{{ p }}</button>
      </template>
      <button class="btn-page" :disabled="currentPage >= totalPages" @click="fetchSubmissions(currentPage + 1)">Next →</button>
      <span style="color: var(--color-foreground-secondary)">Page {{ currentPage }} / {{ totalPages }} ({{ totalCount }} total)</span>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from "@/config/api.js";
import { authStore } from "@/store/auth.js";

const PAGE_SIZE = 20;

export default {
  name: "PODashboard",
  data() {
    return {
      activeTab:       "phase1",
      selectedStatus:  "",
      selectedYear:    "",
      selectedCurrent: "",
      searchKeyword:   "",
      searchTimer:     null,
      downloadingPDF:  false,
      downloadingCSV:  false,
      downloadingZIP:  false,
      loading:         true,
      submissions:     [],
      availableYears:  [],
      currentPage:     1,
      totalPages:      1,
      totalCount:      0,
    };
  },
  computed: {
    isAdmin() { return authStore.role === 'admin'; },
    isDownloading() { return this.downloadingPDF || this.downloadingCSV || this.downloadingZIP; },
    pageRange() {
      const range = [];
      const start = Math.max(1, this.currentPage - 2);
      const end   = Math.min(this.totalPages, this.currentPage + 2);
      for (let i = start; i <= end; i++) range.push(i);
      return range;
    },
  },
  async created() {
    await Promise.all([this.fetchYears(), this.fetchSubmissions(1)]);
  },
  methods: {
    onSearchInput() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.fetchSubmissions(1), 350);
    },

    async fetchYears() {
      try {
        const res  = await fetch(createApiUrl('/api/submissions/years'));
        const data = await res.json();
        if (Array.isArray(data)) this.availableYears = data;
      } catch (e) { console.error('Failed to load years:', e); }
    },

    async fetchSubmissions(page = 1) {
      this.loading = true;
      try {
        const params = new URLSearchParams({
          page,
          limit: PAGE_SIZE,
          ...(this.selectedStatus  ? { status:    this.selectedStatus  } : {}),
          ...(this.selectedYear    ? { year:      this.selectedYear    } : {}),
          ...(this.selectedCurrent ? { isCurrent: this.selectedCurrent } : {}),
          ...(this.searchKeyword.trim() ? { search: this.searchKeyword.trim() } : {}),
        });
        const res  = await fetch(createApiUrl(`/api/submissions?${params}`));
        const body = await res.json();
        this.submissions  = Array.isArray(body) ? body : (body.data || []);
        this.currentPage  = body.page  || page;
        this.totalPages   = body.pages || 1;
        this.totalCount   = body.total || this.submissions.length;
      } catch (err) {
        console.error('Failed to load submissions:', err);
      } finally {
        this.loading = false;
      }
    },

    switchTab(phase) {
      this.activeTab = phase;
      if (phase === 'phase2') this.$router.push('/po-dashboard-phase2');
    },

    goToReviewDetails(id) {
      this.$router.push(`/po-review-details/${id}`);
    },

    logout() {
      if (confirm('Are you sure you want to logout?')) {
        authStore.logout();
        this.$router.push('/login');
      }
    },

    _buildExportParams() {
      const p = {};
      if (this.selectedYear)    p.year   = this.selectedYear;
      if (this.selectedStatus)  p.status = this.selectedStatus;
      return new URLSearchParams(p).toString();
    },

    async _triggerDownload(url, filename) {
      const res = await fetch(createApiUrl(url));
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(a.href);
    },

    async downloadZIP() {
      this.downloadingZIP = true;
      try {
        const qs = this._buildExportParams();
        const ts = new Date().toISOString().slice(0,10);
        await this._triggerDownload(`/api/export/submissions/zip?${qs}`, `internship-pdfs-${ts}.zip`);
      } catch (e) { alert('ZIP download failed: ' + e.message); }
      finally { this.downloadingZIP = false; }
    },

    async downloadPDF() {
      this.downloadingPDF = true;
      try {
        const ts = new Date().toISOString().slice(0,10).replace(/-/g, '');
        await this._triggerDownload('/api/export/applications/pdf', `internship-applications-${ts}.pdf`);
      } catch (e) { alert('PDF download failed: ' + e.message); }
      finally { this.downloadingPDF = false; }
    },

    async downloadCSV() {
      this.downloadingCSV = true;
      try {
        const ts = new Date().toISOString().slice(0,10).replace(/-/g, '');
        await this._triggerDownload('/api/export/applications/csv', `internship-applications-${ts}.csv`);
      } catch (e) { alert('CSV download failed: ' + e.message); }
      finally { this.downloadingCSV = false; }
    },

    async downloadOnePDF(id, name) {
      try {
        const safe = (name || id).replace(/[^a-z0-9]/gi, '_');
        await this._triggerDownload(`/api/submission/${id}/download/pdf`, `${safe}.pdf`);
      } catch (e) { alert('PDF download failed: ' + e.message); }
    },

    async deleteSubmission(id) {
      if (!this.isAdmin) {
        alert('Only admin can delete submissions.');
        return;
      }
      if (!confirm('Delete this submission permanently?')) return;

      try {
        const res = await fetch(createApiUrl(`/api/submission/${id}`), { method: 'DELETE' });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Failed to delete submission');
        }
        await this.fetchSubmissions(this.currentPage);
      } catch (e) {
        alert('Delete failed: ' + e.message);
      }
    },
  },
};
</script>

<style scoped>
.dashboard-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--color-border);
}

.tabs-row {
  display: flex;
  height: 44px;
  width: 100%;
  border-bottom: 1px solid var(--color-border);
}

.tab-item {
  padding: 12px;
  font-size: 14px;
  cursor: pointer;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
}

.tab-active   { background-color: var(--color-primary-light); border-bottom: 2px solid var(--color-primary); color: var(--color-primary); font-weight: 600; }
.tab-inactive { color: var(--color-foreground-secondary); font-weight: 500; }

.filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-md);
  flex-wrap: wrap;
}

.filter-select {
  height: 34px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 8px;
  font-size: 13px;
  background: white;
}

.filter-input {
  height: 34px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 10px;
  font-size: 13px;
  background: white;
  width: 200px;
  outline: none;
  transition: border-color 0.2s;
}
.filter-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.1);
}

.reviewed-by {
  font-size: 10px;
  color: var(--color-foreground-secondary, #555);
  margin-top: 2px;
  word-break: break-all;
  line-height: 1.3;
}

.btn-export {
  padding: 8px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: white;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.btn-export:hover:not(:disabled) { background-color: var(--color-background-secondary); }
.btn-export:disabled              { opacity: 0.6; cursor: not-allowed; }
.btn-export-pdf { border-color: #dc3545; color: #dc3545; }
.btn-export-pdf:hover:not(:disabled) { background: #dc3545; color: white; }
.btn-export-csv { border-color: #28a745; color: #28a745; }
.btn-export-csv:hover:not(:disabled) { background: #28a745; color: white; }
.btn-export-zip { border-color: #6f42c1; color: #6f42c1; }
.btn-export-zip:hover:not(:disabled) { background: #6f42c1; color: white; }

.table-container {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--color-background);
}

.table-row {
  display: flex;
  align-items: center;
  padding: 0 var(--spacing-md);
  gap: var(--spacing-md);
  border-bottom: 1px solid var(--color-border);
}

.table-header    { height: 44px; background-color: var(--color-background-secondary); font-weight: 600; font-size: 12px; }
.table-body-row  { min-height: 52px; font-size: 13px; color: var(--color-foreground); padding-top: 6px; padding-bottom: 6px; }

.status-badge    { padding: 3px 10px; border-radius: 12px; font-size: 12px; font-weight: 500; display: inline-block; }
.status-pending  { background-color: #fff7e6; color: #ad6f00; }
.status-approved { background-color: #d4edda; color: #155724; }
.status-rejected { background-color: #f8d7da; color: #721c24; }

.btn-review {
  height: 30px;
  padding: 0 12px;
  background-color: var(--color-primary);
  border-radius: var(--radius-md);
  color: white;
  border: none;
  cursor: pointer;
  font-size: 12px;
}
.btn-review:hover { opacity: 0.9; }

.btn-dl-pdf {
  height: 30px;
  width: 30px;
  background: white;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-dl-pdf:hover { background: var(--color-background-secondary); }

.btn-page {
  padding: 4px 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: white;
  cursor: pointer;
  font-size: 13px;
}
.btn-page:disabled       { opacity: 0.4; cursor: not-allowed; }
.btn-page-active         { background: var(--color-primary); color: white; border-color: var(--color-primary); }
.btn-page:hover:not(:disabled):not(.btn-page-active) { background: var(--color-background-secondary); }
</style>
