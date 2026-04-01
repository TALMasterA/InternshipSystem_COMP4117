<template>
    <div class="dashboard-container">
        <div class="header-bar">
            <div>
                <div style="font-size: 20px; font-weight: 600;">Internship Submissions - Review Queue</div>
            </div>
            <div style="font-size: 13px; color: var(--color-foreground-secondary);">
                <span style="cursor: pointer; color: var(--color-primary);" @click="logout">Logout</span>
            </div>
        </div>

        <div class="tabs-row">
            <div 
                class="tab-item" 
                :class="activeTab === 'phase1' ? 'tab-active' : 'tab-inactive'"
                @click="switchTab('phase1')">
                Phase 1: Applications
            </div>
            <div 
                class="tab-item" 
                :class="activeTab === 'phase2' ? 'tab-active' : 'tab-inactive'"
                @click="switchTab('phase2')">
                Phase 2: Contracts
            </div>
        </div>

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
                        <option value="Submitted">Submitted</option>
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
        </div>

        <div class="table-container">
            <!-- Header -->
            <div class="table-row table-header">
                <div style="width: 180px">Student</div>
                <div style="width: 100px">Year</div>
                <div style="flex: 1">Organization / Position</div>
                <div style="width: 180px">Status</div>
                <div :style="{ width: isAdmin ? '250px' : '180px', textAlign: 'right' }">Actions</div>
            </div>

            <div v-if="loading" style="padding: 32px; text-align: center; color: var(--color-foreground-secondary)">Loading…</div>

            <div v-else-if="submissions.length === 0" style="padding: 32px; text-align: center; color: var(--color-foreground-secondary)">
                No Phase 2 submissions found.
            </div>

            <!-- Rows -->
            <div v-for="s in submissions" :key="s._id || s.id" class="table-row table-body-row">
                <div style="width: 180px">
                    <div style="font-weight: 500">{{ s.studentName }}</div>
                    <div style="font-size: 11px; color: var(--color-foreground-secondary)">{{ s.studentId }}</div>
                </div>
                <div style="width: 100px; font-size: 12px; color: var(--color-foreground-secondary)">{{ s.academicYear || '—' }}</div>
                <div style="flex: 1">
                    <div>{{ s.organization }}</div>
                    <div style="font-size: 11px; color: var(--color-foreground-secondary)">{{ s.position }}</div>
                </div>
                <div style="width: 180px">
                    <span class="status-badge" :class="'status-' + (s.phase2Status || 'Submitted').toLowerCase().replace(' ', '-')">
                        {{ s.phase2Status || 'Submitted' }}
                    </span>
                    <div v-if="(s.phase2Status === 'Approved' || s.phase2Status === 'Rejected') && s.phase2ReviewedByEmail" class="reviewed-by">
                        by {{ s.phase2ReviewedByEmail }}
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
import { createApiUrl } from '@/config/api.js';
import { authStore } from '@/store/auth.js';

const PAGE_SIZE = 20;

export default {
    name: 'PODashboardPhase2',
    data() {
        return {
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

.tab-active {
    background-color: var(--color-primary-light);
    border-bottom: 2px solid var(--color-primary);
    color: var(--color-primary);
    font-weight: 600;
}

.tab-inactive {
    color: var(--color-foreground-secondary);
    font-weight: 500;
}

.filter-row {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
}

.filter-select {
    height: 36px;
    padding: 6px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: 13px;
    background-color: var(--color-background);
    color: var(--color-foreground);
    cursor: pointer;
}

.filter-select:hover {
    border-color: var(--color-primary);
}

.filter-input {
    height: 36px;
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

.table-header {
    height: 48px;
    background-color: var(--color-background-secondary);
    font-weight: 600;
    font-size: 13px;
    color: var(--color-foreground);
}

.table-body-row {
    height: 56px;
    font-size: 14px;
    color: var(--color-foreground);
}

.status-badge {
    padding: 4px 8px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 500;
    display: inline-block;
    background-color: var(--color-warning-light);
    color: var(--color-warning);
}

.status-pending-review {
    background-color: var(--color-warning-light);
    color: var(--color-warning);
}

.status-submitted {
    background-color: var(--color-warning-light);
    color: var(--color-warning);
}

.status-not-started {
    background-color: #e0e0e0;
    color: #424242;
}

.status-approved {
    background-color: #d4edda;
    color: #155724;
}

.status-rejected {
    background-color: #f8d7da;
    color: #721c24;
}

.actions-cell {
    display: flex;
    align-items: center;
    gap: 8px;
}

.btn-review {
    width: 70px;
    height: 32px;
    background-color: var(--color-primary);
    border-radius: 6px;
    color: white;
    border: none;
    cursor: pointer;
    font-size: 12px;
    font-weight: 500;
}

.btn-review:hover {
    opacity: 0.9;
}

.btn-delete {
    width: 32px;
    height: 32px;
    background-color: var(--color-error-light);
    border: 1px solid var(--color-error);
    border-radius: 6px;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 14px;
    cursor: pointer;
}

.btn-delete:hover {
    opacity: 0.9;
}

.file-link {
    color: var(--color-primary);
    text-decoration: underline;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
}

.file-link:hover {
    opacity: 0.8;
}

.file-icon {
    width: 20px;
    height: 20px;
    background-color: var(--color-primary);
    border-radius: 4px;
}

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

.btn-dl-pdf:hover {
    background: var(--color-background-secondary);
}

.btn-page {
    padding: 4px 10px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: white;
    cursor: pointer;
    font-size: 13px;
}

.btn-page:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.btn-page-active {
    background: var(--color-primary);
    color: white;
    border-color: var(--color-primary);
}

.btn-page:hover:not(:disabled):not(.btn-page-active) {
    background: var(--color-background-secondary);
}
</style>
