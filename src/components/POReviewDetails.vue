<template>
    <div class="review-page">
        <div class="header">
            <div style="font-size: 18px; font-weight: 600;">Review: {{ submission.studentName }} - {{ submission.organization }}</div>
            <a class="back-link" @click="goBack">← Back to Queue</a>
        </div>

        <div class="flex-column" style="gap: var(--spacing-lg);">
            <!-- Validation Section -->
            <div class="section-card">
                <div style="font-size: 14px; font-weight: 600;">Validation Checklist</div>
                
                <div v-for="(item, index) in validationChecklist" :key="index" class="validation-item">
                    <div class="check-box">✓</div>
                    <div style="font-size: 12px;">{{ item }}</div>
                </div>
            </div>

            <!-- Submission Info -->
            <div class="section-card">
                <div style="font-size: 14px; font-weight: 600;">Submission Information</div>
                
                <div class="info-row">
                    <div class="info-field">
                        <div class="info-label">Student</div>
                        <div class="info-value">{{ submission.studentName }} ({{ submission.studentId }})</div>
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
                <div style="font-size: 13px; font-weight: 500;">PO Feedback (if rejecting)</div>
                <textarea 
                    v-model="feedback"
                    style="width: 100%; height: 80px; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 8px; resize: none;">
                </textarea>
            </div>

            <!-- Actions -->
            <div class="action-row">
                <button class="btn-reject" @click="rejectSubmission">Reject Request</button>
                <button class="btn-approve" @click="approveSubmission">Approve Request</button>
            </div>
        </div>
    </div>
</template>

<script>
export default {
    name: 'POReviewDetails',
    data() {
        return {
            feedback: '',
            validationChecklist: [
                'Internship aligns with HSWB3005 objectives',
                'Sufficient detail for academic assessment',
                'Start date confirmed - not started yet'
            ],
            submission: {
                studentName: 'John Doe',
                studentId: 'S1234567',
                organization: 'Tech Corp Ltd',
                position: 'Software Engineer Intern',
                duration: 'June - August 2024'
            }
        }
    },
    methods: {
        approveSubmission() {
            alert('Submission approved!');
            this.$router.push('/po-dashboard');
        },
        rejectSubmission() {
            if (!this.feedback) {
                alert('Please provide feedback before rejecting');
                return;
            }
            alert('Submission rejected with feedback');
            this.$router.push('/po-dashboard');
        },
        goBack() {
            this.$router.push('/po-dashboard');
        }
    }
}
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
