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
          <span v-if="isAdmin" class="nav-link" @click="$router.push('/admin')">
            <svg class="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
            Admin Panel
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
        <h1 class="page-title">Submission Review Queue</h1>
        <p class="page-subtitle">Review and manage student internship contracts</p>
      </div>

      <!-- Tabs -->
      <div class="tabs-row">
        <button class="tab-item" :class="activeTab === 'phase1' ? 'tab-active' : 'tab-inactive'" @click="switchTab('phase1')">
          <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Phase 1: Applications
        </button>
        <button class="tab-item" :class="activeTab === 'phase2' ? 'tab-active' : 'tab-inactive'" @click="switchTab('phase2')">
          <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          Phase 2: Contracts
        </button>
      </div>

      <!-- Summary stat cards -->
      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-value">{{ totalCount }}</div>
          <div class="stat-label">Total</div>
        </div>
        <div class="stat-card stat-card-submitted">
          <div class="stat-value">{{ submittedCount }}</div>
          <div class="stat-label">Submitted</div>
        </div>
        <div class="stat-card stat-card-approved">
          <div class="stat-value">{{ approvedCount }}</div>
          <div class="stat-label">Approved</div>
        </div>
        <div class="stat-card stat-card-rejected">
          <div class="stat-value">{{ rejectedCount }}</div>
          <div class="stat-label">Rejected</div>
        </div>
      </div>

      <!-- Toolbar: filters -->
      <div class="toolbar-card">
        <div class="toolbar-filters">
          <!-- Search box -->
          <div class="filter-group">
            <label class="filter-label">Search</label>
            <div class="search-wrapper">
              <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                v-model="searchKeyword"
                class="filter-input"
                placeholder="Search name, ID, org…"
                @input="onSearchInput"
              />
            </div>
          </div>

          <!-- Status filter -->
          <div class="filter-group">
            <label class="filter-label">Status</label>
            <select v-model="selectedStatus" class="filter-select" @change="fetchSubmissions(1)">
              <option value="">All</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <!-- Year filter -->
          <div class="filter-group">
            <label class="filter-label">Year</label>
            <select v-model="selectedYear" class="filter-select" @change="fetchSubmissions(1)">
              <option value="">All Years</option>
              <option v-for="y in availableYears" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>

          <!-- Current / Past toggle -->
          <div class="filter-group">
            <label class="filter-label">Students</label>
            <select v-model="selectedCurrent" class="filter-select" @change="fetchSubmissions(1)">
              <option value="">All</option>
              <option value="true">Current</option>
              <option value="false">Past</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading-state">
        <div class="spinner"></div>
        <span>Loading submissions…</span>
      </div>

      <!-- Table -->
      <div v-else class="table-card">
        <table class="data-table">
          <thead>
            <tr class="table-header">
              <th class="col-student">Student</th>
              <th class="col-year">Year</th>
              <th class="col-org">Organization / Position</th>
              <th class="col-status">Status</th>
              <th class="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="submissions.length === 0">
              <td colspan="5" class="empty-state">
                <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7"/><path d="M2 17l4-4h4l2 2h4l2-2h4l.002 4A2 2 0 0120 19H4a2 2 0 01-2-2v-0z"/></svg>
                <span>No Phase 2 submissions found.</span>
              </td>
            </tr>
            <tr
              v-for="s in submissions"
              :key="s._id || s.id"
              class="table-body-row"
            >
              <td class="col-student">
                <div class="student-name">{{ s.studentName || s.student }}</div>
                <div class="student-id">{{ s.studentId }}</div>
              </td>
              <td class="col-year">{{ s.academicYear || '—' }}</td>
              <td class="col-org">
                <div class="org-name">{{ s.organization }}</div>
                <div class="org-position">{{ s.position }}</div>
              </td>
              <td class="col-status">
                <span class="status-badge" :class="'status-' + (s.phase2Status || 'Submitted').toLowerCase().replace(' ', '-')">
                  {{ s.phase2Status || 'Submitted' }}
                </span>
                <div v-if="(s.phase2Status === 'Approved' || s.phase2Status === 'Rejected') && s.phase2ReviewedByEmail" class="reviewed-by">
                  by {{ s.phase2ReviewedByEmail }}
                </div>
              </td>
              <td class="col-actions">
                <div class="action-btns">
                  <button class="btn-review" @click="goToReviewDetails(s._id || s.id)">
                    <svg class="btn-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    Review
                  </button>
                  <button class="btn-action-icon" @click="downloadOnePDF(s._id || s.id, s.studentName || s.student)" title="Download PDF">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  </button>
                  <button
                    v-if="isAdmin"
                    class="btn-action-icon btn-action-danger"
                    @click="deleteSubmission(s._id || s.id)"
                    title="Delete submission"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="pagination-bar">
        <span class="pagination-info">Showing page {{ currentPage }} of {{ totalPages }} ({{ totalCount }} records)</span>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="currentPage <= 1" @click="fetchSubmissions(currentPage - 1)">
            <svg class="page-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <template v-for="p in pageRange" :key="p">
            <button class="btn-page" :class="{ 'btn-page-active': p === currentPage }" @click="fetchSubmissions(p)">{{ p }}</button>
          </template>
          <button class="btn-page" :disabled="currentPage >= totalPages" @click="fetchSubmissions(currentPage + 1)">
            <svg class="page-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { createApiUrl } from '@/config/api.js';
import { authStore } from '@/store/auth.js';

const PAGE_SIZE = 20;

export default {
    name: 'PODashboardPhase2',
    data() {
        return {
            logoUrl: '/hkbu-logo.png',
            authStore,
            activeTab: 'phase2',
            selectedStatus: '',
            searchKeyword: '',
            searchTimer: null,
            submissions: [],
            currentPage: 1,
            totalPages: 1,
            totalCount: 0,
            loading: false,
            availableYears: [],
            selectedYear: '',
            selectedCurrent: '',
        };
    },
    computed: {
        isAdmin() {
            return authStore.role === 'admin';
        },
        submittedCount() { return this.submissions.filter(s => s.phase2Status === 'Submitted').length; },
        approvedCount()  { return this.submissions.filter(s => s.phase2Status === 'Approved').length; },
        rejectedCount()  { return this.submissions.filter(s => s.phase2Status === 'Rejected').length; },
        pageRange() {
            const range = [];
            const start = Math.max(1, this.currentPage - 2);
            const end   = Math.min(this.totalPages, this.currentPage + 2);
            for (let i = start; i <= end; i++) range.push(i);
            return range;
        },
        filteredSubmissions() {
            if (!this.selectedStatus) {
                return this.submissions;
            }
            return this.submissions.filter(s => {
                const status = s.phase2Status || 'Not Started';
                return status.toLowerCase().replace(' ', '-') === this.selectedStatus;
            });
        }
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
                    phase2: 'true',  // Filter for Phase 2 submissions
                    ...(this.selectedStatus  ? { phase2Status: this.selectedStatus  } : {}),
                    ...(this.selectedYear    ? { year: this.selectedYear    } : {}),
                    ...(this.selectedCurrent ? { isCurrent: this.selectedCurrent } : {}),
                    ...(this.searchKeyword.trim() ? { search: this.searchKeyword.trim() } : {}),
                });
                const res  = await fetch(createApiUrl(`/api/submissions?${params}`));
                const body = await res.json();
                // Filter to only show submissions where phase2Status is not "Not Started"
                let data = Array.isArray(body) ? body : (body.data || []);
                data = data.filter(s => s.phase2Status && s.phase2Status !== 'Not Started');
                this.submissions  = data;
                this.currentPage  = body.page  || page;
                this.totalPages   = body.pages || 1;
                this.totalCount   = body.total || this.submissions.length;
            } catch (err) {
                console.error('Failed to load submissions:', err);
            } finally {
                this.loading = false;
            }
        },

        async switchTab(phase) {
            this.activeTab = phase;
            if (phase === 'phase1') await this.$router.push('/po-dashboard');
        },

        goToReviewDetails(id) {
            this.$router.push(`/po-review-details-phase2/${id}`);
        },

        downloadFile(url) {
            window.open(createApiUrl(url), '_blank');
        },

        async downloadOnePDF(id, name) {
            try {
                const safe = (name || id).replace(/[^a-z0-9]/gi, '_');
                const res = await fetch(createApiUrl(`/api/submission/${id}/download/pdf`));
                if (!res.ok) throw new Error('Download failed');
                const blob = await res.blob();
                const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${safe}.pdf` });
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(a.href);
            } catch (e) { alert('PDF download failed: ' + e.message); }
        },

        logout() {
            if (confirm('Are you sure you want to logout?')) {
                authStore.logout();
                this.$router.push('/login');
            }
        },

        async deleteSubmission(id) {
            if (!this.isAdmin) {
                alert('Only admin can delete submissions.');
                return;
            }
            if (!confirm('Are you sure you want to delete this submission?')) return;
            try {
                const res = await fetch(createApiUrl(`/api/submission/${id}`), { method: 'DELETE' });
                if (res.ok) {
                    alert('Submission deleted');
                    this.fetchSubmissions(this.currentPage);
                } else {
                    alert('Failed to delete submission');
                }
            } catch (err) {
                alert('Error: ' + err.message);
            }
        }
    }
};
</script>

<style scoped>
/* ── Page layout ──────────────────────────────────────────────────────── */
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
  color: var(--color-foreground-secondary);
  transition: all 0.15s;
}
.nav-link:hover { background: var(--color-background-secondary); color: var(--color-primary); }
.nav-link-logout:hover { color: var(--color-error); }
.nav-link-icon { width: 16px; height: 16px; }

/* ── Dashboard container ──────────────────────────────────────────────── */
.dashboard-container {
  max-width: 1280px;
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

/* ── Tabs ─────────────────────────────────────────────────────────────── */
.tabs-row {
  display: flex;
  gap: 4px;
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 4px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  width: fit-content;
}
.tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 20px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  border-radius: var(--radius-md);
  transition: all 0.15s;
  background: transparent;
}
.tab-icon { width: 16px; height: 16px; }
.tab-active {
  background: var(--color-primary);
  color: #fff;
  box-shadow: 0 1px 3px rgba(0,102,204,0.3);
}
.tab-inactive {
  color: var(--color-foreground-secondary);
}
.tab-inactive:hover {
  background: var(--color-background-secondary);
  color: var(--color-foreground);
}

/* ── Stats row ────────────────────────────────────────────────────────── */
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}
.stat-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 16px 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  border-left: 4px solid var(--color-primary);
}
.stat-card-submitted { border-left-color: #eab308; }
.stat-card-approved  { border-left-color: #16a34a; }
.stat-card-rejected  { border-left-color: #dc2626; }
.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-foreground);
  line-height: 1;
}
.stat-label {
  font-size: 12px;
  color: var(--color-foreground-secondary);
  margin-top: 4px;
  text-transform: uppercase;
  font-weight: 600;
  letter-spacing: 0.04em;
}

/* ── Toolbar card (filters) ───────────────────────────────────────────── */
.toolbar-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 16px 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  display: flex;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}
.toolbar-filters {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.filter-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-foreground-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.search-wrapper {
  position: relative;
}
.search-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 15px;
  height: 15px;
  color: var(--color-foreground-secondary);
  pointer-events: none;
}

.filter-input {
  height: 36px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 10px 0 32px;
  font-size: 13px;
  background: #fff;
  width: 220px;
  outline: none;
  transition: all 0.15s;
}
.filter-input:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(0,102,204,0.1);
}

.filter-select {
  height: 36px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 28px 0 10px;
  font-size: 13px;
  background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E") no-repeat right 8px center;
  -webkit-appearance: none;
  appearance: none;
  cursor: pointer;
  outline: none;
  transition: all 0.15s;
  min-width: 110px;
}
.filter-select:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(0,102,204,0.1);
}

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

/* ── Data table ───────────────────────────────────────────────────────── */
.table-card {
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  overflow: hidden;
}
.data-table {
  width: 100%;
  border-collapse: collapse;
}
.data-table th,
.data-table td {
  text-align: left;
  padding: 12px 16px;
}
.data-table thead tr {
  border-bottom: 2px solid var(--color-border);
}
.table-header th {
  font-size: 11px;
  font-weight: 700;
  color: var(--color-foreground-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #fafbfc;
}
.table-body-row {
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.1s;
}
.table-body-row:last-child { border-bottom: none; }
.table-body-row:hover { background: #f8fafc; }

.col-student { width: 180px; }
.col-year    { width: 110px; }
.col-org     { max-width: 280px; }
.col-status  { width: 200px; }
.col-actions { width: 180px; text-align: right; }

.student-name { font-weight: 600; font-size: 13px; color: var(--color-foreground); }
.student-id   { font-size: 11px; color: var(--color-foreground-secondary); margin-top: 1px; }
.col-year     { font-size: 13px; color: var(--color-foreground-secondary); }
.org-name     { font-size: 13px; font-weight: 500; }
.org-position { font-size: 11px; color: var(--color-foreground-secondary); margin-top: 1px; }

/* ── Status badges ────────────────────────────────────────────────────── */
.status-badge {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  display: inline-block;
  letter-spacing: 0.01em;
}
.status-submitted     { background: #fef9c3; color: #92400e; }
.status-pending-review { background: #fef9c3; color: #92400e; }
.status-not-started   { background: #e0e0e0; color: #424242; }
.status-approved      { background: #dcfce7; color: #166534; }
.status-rejected      { background: #fee2e2; color: #991b1b; }

.reviewed-by {
  font-size: 10px;
  color: var(--color-foreground-secondary, #555);
  margin-top: 3px;
  word-break: break-all;
  line-height: 1.3;
}

/* ── Empty state ──────────────────────────────────────────────────────── */
.empty-state {
  text-align: center;
  padding: 48px 16px !important;
  color: var(--color-foreground-secondary);
  font-size: 14px;
}
.empty-icon {
  width: 40px;
  height: 40px;
  color: var(--color-border);
  margin-bottom: 8px;
}
.empty-state span { display: block; }

/* ── Action buttons (per row) ─────────────────────────────────────────── */
.action-btns {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
}
.btn-review {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 14px;
  background: var(--color-primary);
  border-radius: var(--radius-md);
  color: #fff;
  border: none;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.15s;
}
.btn-review:hover { background: #0055aa; box-shadow: 0 2px 4px rgba(0,102,204,0.25); }
.btn-icon-sm { width: 14px; height: 14px; }

.btn-action-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-foreground-secondary);
}
.btn-action-icon svg { width: 15px; height: 15px; }
.btn-action-icon:hover { background: var(--color-background-secondary); color: var(--color-primary); border-color: var(--color-primary); }
.btn-action-danger:hover { color: var(--color-error); border-color: var(--color-error); background: var(--color-error-light); }

/* ── Pagination ───────────────────────────────────────────────────────── */
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
}
.pagination-info {
  font-size: 13px;
  color: var(--color-foreground-secondary);
}
.pagination-controls {
  display: flex;
  align-items: center;
  gap: 4px;
}
.btn-page {
  min-width: 34px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: #fff;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  color: var(--color-foreground);
}
.btn-page:disabled       { opacity: 0.35; cursor: not-allowed; }
.btn-page-active         { background: var(--color-primary); color: #fff; border-color: var(--color-primary); box-shadow: 0 1px 3px rgba(0,102,204,0.3); }
.btn-page:hover:not(:disabled):not(.btn-page-active) { background: var(--color-background-secondary); border-color: #ccc; }
.page-arrow { width: 16px; height: 16px; }

/* ── Responsive ───────────────────────────────────────────────────────── */
@media (max-width: 900px) {
  .stats-row { grid-template-columns: repeat(2, 1fr); }
  .toolbar-card { flex-direction: column; align-items: stretch; }
}
@media (max-width: 640px) {
  .stats-row { grid-template-columns: 1fr 1fr; }
  .pagination-bar { flex-direction: column; gap: 8px; }
  .top-nav-inner { padding: 0 var(--spacing-md); }
  .dashboard-container { padding: var(--spacing-md); }
  .data-table th, .data-table td { padding: 10px 8px; font-size: 12px; }
}
</style>
