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
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
            </select>
        </div>

        <div class="table-container">
            <!-- Header -->
            <div class="table-row table-header">
                <div style="width: 200px;">Student</div>
                <div style="flex: 1;">Organization / Position</div>
                <div style="width: 120px;">Status</div>
                <div style="width: 100px;">Action</div>
            </div>

            <!-- Rows -->
            <div v-for="submission in filteredSubmissions" :key="submission.id" class="table-row table-body-row">
                <div style="width: 200px;">{{ submission.student }}</div>
                <div style="flex: 1;">{{ submission.organization }} / {{ submission.position }}</div>
                <div style="width: 120px;">
                    <span class="status-badge" :class="'status-' + submission.status.toLowerCase()">
                        {{ submission.status }}
                    </span>
                </div>
                <div style="width: 100px;">
                    <button class="btn-review" @click="goToReviewDetails(submission.id)">Review</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
export default {
    name: 'PODashboard',
    data() {
        return {
            activeTab: 'phase1',
            selectedStatus: '',
            submissions: [
                {
                    id: 1,
                    student: 'John Doe',
                    organization: 'Tech Corp',
                    position: 'Software Engineer',
                    status: 'Pending'
                },
                {
                    id: 2,
                    student: 'Jane Smith',
                    organization: 'Finance Inc',
                    position: 'Financial Analyst',
                    status: 'Approved'
                },
                {
                    id: 3,
                    student: 'Mike Johnson',
                    organization: 'Design Studio',
                    position: 'UI/UX Designer',
                    status: 'Pending'
                }
            ]
        }
    },
    computed: {
        filteredSubmissions() {
            if (!this.selectedStatus) {
                return this.submissions;
            }
            return this.submissions.filter(s => s.status.toLowerCase() === this.selectedStatus);
        }
    },
    methods: {
        switchTab(phase) {
            this.activeTab = phase;
            if (phase === 'phase2') {
                this.$router.push('/po-dashboard-phase2');
            }
        },
        goToReviewDetails(id) {
            this.$router.push(`/po-review-details/${id}`);
        },
        logout() {
            if (confirm('Are you sure you want to logout?')) {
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
    font-size: 12px;
    color: var(--color-foreground);
}

.table-body-row {
    height: 56px;
    font-size: 13px;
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

.status-pending {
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

.btn-review {
    width: 100%;
    height: 32px;
    background-color: var(--color-primary);
    border-radius: var(--radius-md);
    color: white;
    border: none;
    cursor: pointer;
    font-size: 12px;
}

.btn-review:hover {
    opacity: 0.9;
}
</style>
