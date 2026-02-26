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
            <div style="font-size: 12px; font-weight: 500;">Filter:</div>
            <select 
                v-model="selectedStatus"
                style="width: 120px; height: 36px; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 4px;">
                <option value="">All Status</option>
                <option value="pending-review">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
            </select>
        </div>

        <div class="table-container">
            <!-- Header -->
            <div class="table-row table-header" style="gap: 16px;">
                <div style="width: 180px;">Student Name</div>
                <div style="width: 120px;">Student ID</div>
                <div style="flex: 1;">Contract File</div>
                <div style="width: 120px;">Status</div>
                <div style="width: 100px;">Actions</div>
            </div>

            <!-- Rows -->
            <div v-for="submission in filteredSubmissions" :key="submission.id" class="table-row table-body-row" style="gap: 16px;">
                <div style="width: 180px;">{{ submission.studentName }}</div>
                <div style="width: 120px; color: var(--color-foreground-secondary);">{{ submission.studentId }}</div>
                <div style="flex: 1;">
                    <div class="file-link" @click="downloadFile(submission.fileUrl)">
                        <div class="file-icon"></div>
                        <span>{{ submission.fileName }}</span>
                    </div>
                </div>
                <div style="width: 120px;">
                    <span class="status-badge" :class="'status-' + submission.status.toLowerCase().replace(' ', '-')">
                        {{ submission.status }}
                    </span>
                </div>
                <div class="actions-cell" style="width: 100px;">
                    <button class="btn-review" @click="goToReviewDetails(submission.id)">Review</button>
                    <div class="btn-delete" @click="deleteSubmission(submission.id)">🗑️</div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { authStore } from '@/store/auth.js';

export default {
    name: 'PODashboardPhase2',
    data() {
        return {
            activeTab: 'phase2',
            selectedStatus: '',
            submissions: [
                {
                    id: 1,
                    studentName: 'John Doe',
                    studentId: 'S1234567',
                    fileName: 'contract_signed_john.pdf',
                    fileUrl: '/files/contract_signed_john.pdf',
                    status: 'Pending Review'
                },
                {
                    id: 2,
                    studentName: 'Jane Smith',
                    studentId: 'S1234568',
                    fileName: 'contract_signed_jane.pdf',
                    fileUrl: '/files/contract_signed_jane.pdf',
                    status: 'Approved'
                },
                {
                    id: 3,
                    studentName: 'Mike Johnson',
                    studentId: 'S1234569',
                    fileName: 'contract_signed_mike.pdf',
                    fileUrl: '/files/contract_signed_mike.pdf',
                    status: 'Pending Review'
                }
            ]
        }
    },
    computed: {
        filteredSubmissions() {
            if (!this.selectedStatus) {
                return this.submissions;
            }
            return this.submissions.filter(s => s.status.toLowerCase().replace(' ', '-') === this.selectedStatus);
        }
    },
    methods: {
        switchTab(phase) {
            this.activeTab = phase;
            if (phase === 'phase1') {
                this.$router.push('/po-dashboard');
            }
        },
        goToReviewDetails(id) {
            this.$router.push(`/po-review-details/${id}`);
        },
        deleteSubmission(id) {
            if (confirm('Are you sure you want to delete this submission?')) {
                this.submissions = this.submissions.filter(s => s.id !== id);
                alert('Submission deleted');
            }
        },
        downloadFile(fileUrl) {
            window.open(fileUrl, '_blank');
        },
        logout() {
            if (confirm('Are you sure you want to logout?')) {
                authStore.logout();
                this.$router.push('/login');
            }
        }
    }
}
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
</style>
