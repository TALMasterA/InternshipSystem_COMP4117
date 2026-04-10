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
          <span class="nav-link" @click="$router.push('/po-dashboard')">
            <svg class="nav-link-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
            PO Dashboard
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
        <h1 class="page-title">Admin Panel</h1>
        <p class="page-subtitle">System administration and data management</p>
      </div>

      <!-- Stats -->
      <div v-if="stats" class="stats-row">
        <div class="stat-card stat-card-users">
          <div class="stat-value">{{ stats.users }}</div>
          <div class="stat-label">Users</div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="tabs-row">
        <button class="tab-item" :class="activeTab === 'submissions' ? 'tab-active' : 'tab-inactive'" @click="activeTab = 'submissions'">
          <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Manage Submissions
        </button>
        <button class="tab-item" :class="activeTab === 'users' ? 'tab-active' : 'tab-inactive'" @click="activeTab = 'users'; loadUsers()">
          <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          Manage Users
        </button>
        <button class="tab-item" :class="activeTab === 'import' ? 'tab-active' : 'tab-inactive'" @click="activeTab = 'import'">
          <svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Import & Email
        </button>
      </div>

      <!-- TAB: Submissions Management -->
      <div v-if="activeTab === 'submissions'">

        <div class="section-card">
          <div class="section-title">Edit Submission Record</div>

          <div class="search-row">
            <input
              v-model="editId"
              class="input-field"
              placeholder="Submission ID or Student ID"
              style="flex: 1"
            />
            <button class="btn-primary" @click="loadEditRecord" :disabled="editLoading">
              {{ editLoading ? '…' : 'Load' }}
            </button>
          </div>

          <div v-if="editError" class="alert-error">{{ editError }}</div>
          <div v-if="editSuccess" class="alert-success">{{ editSuccess }}</div>

          <template v-if="editRecord">
            <!-- Phase 1 Fields -->
            <div class="phase-heading">Phase 1 – Internship Application</div>
            <div class="form-grid">
              <div v-for="field in editableFields" :key="field.key" class="form-row">
                <label class="form-label">{{ field.label }}</label>
                <select v-if="field.key === 'status'" v-model="editRecord[field.key]" class="input-field">
                  <option>Pending</option>
                  <option>Approved</option>
                  <option>Rejected</option>
                </select>
                <input v-else class="input-field" v-model="editRecord[field.key]" :placeholder="field.label" />
              </div>

              <!-- Teacher message (rejection reason) -->
              <div class="form-row" style="grid-column: 1 / -1">
                <label class="form-label">PO Note / Rejection Reason</label>
                <textarea class="input-field" v-model="editRecord.teacherMessage" rows="3" style="resize: vertical"></textarea>
              </div>
            </div>

            <!-- Phase 2 Fields -->
            <div class="phase-heading">Phase 2 – Agreement / Contract</div>
            <div class="form-grid">
              <div v-for="field in phase2Fields" :key="field.key" class="form-row">
                <label class="form-label">{{ field.label }}</label>
                <select v-if="field.key === 'phase2Status'" v-model="editRecord[field.key]" class="input-field">
                  <option>Not Started</option>
                  <option>Submitted</option>
                  <option>Approved</option>
                  <option>Rejected</option>
                </select>
                <input v-else class="input-field" v-model="editRecord[field.key]" :placeholder="field.label" :readonly="field.readonly" />
              </div>

              <!-- Phase 2 feedback -->
              <div class="form-row" style="grid-column: 1 / -1">
                <label class="form-label">Phase 2 PO Feedback</label>
                <textarea class="input-field" v-model="editRecord.phase2Message" rows="3" style="resize: vertical"></textarea>
              </div>
            </div>

            <div class="action-row">
              <button class="btn-primary" @click="saveEdit" :disabled="saving">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                {{ saving ? 'Saving…' : 'Save Changes' }}
              </button>
              <button class="btn-secondary" @click="sendEmailToStudent" :disabled="emailSending || !editRecord.studentEmail">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                {{ emailSending ? 'Sending…' : 'Email Student' }}
              </button>
              <button class="btn-danger" @click="deleteSubmission" :disabled="deleting">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                {{ deleting ? 'Deleting…' : 'Delete' }}
              </button>
              <button class="btn-outline" @click="clearEdit">Clear</button>
            </div>
          </template>
        </div>
      </div>

      <!-- TAB: User Management -->
      <div v-if="activeTab === 'users'" class="section-card">
        <div class="section-title">
          <svg class="section-title-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          User Management
        </div>

        <div class="action-row">
          <button class="btn-primary" @click="loadUsers" :disabled="usersLoading">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
            {{ usersLoading ? 'Loading…' : 'Load Users' }}
          </button>
          <button class="btn-secondary" @click="showCreateUser = !showCreateUser">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            {{ showCreateUser ? 'Cancel' : 'Create User' }}
          </button>
        </div>

        <!-- Create New User Form -->
        <div v-if="showCreateUser" class="create-user-card">
          <div class="subsection-title">Create New User</div>
          <div class="form-grid-3">
            <div class="form-row">
              <label class="form-label">User ID (8 digits)</label>
              <input class="input-field" v-model="newUser.userId" placeholder="Optional: 12345678" maxlength="8" />
            </div>
            <div class="form-row">
              <label class="form-label">Email *</label>
              <input class="input-field" v-model="newUser.email" placeholder="user@example.com" />
            </div>
            <div class="form-row">
              <label class="form-label">Password *</label>
              <input class="input-field" type="password" v-model="newUser.password" placeholder="Password" />
            </div>
            <div class="form-row">
              <label class="form-label">Name</label>
              <input class="input-field" v-model="newUser.name" placeholder="Full Name" />
            </div>
            <div class="form-row">
              <label class="form-label">Role *</label>
              <select class="input-field" v-model="newUser.role">
                <option value="">Select Role</option>
                <option value="student">Student</option>
                <option value="po">PO (Programme Officer)</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div style="margin-top: 12px">
            <button class="btn-primary" @click="createUser" :disabled="creatingUser">
              <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
              {{ creatingUser ? 'Creating…' : 'Create User' }}
            </button>
          </div>
          <div v-if="createUserError" class="alert-error" style="margin-top: 8px">{{ createUserError }}</div>
          <div v-if="createUserSuccess" class="alert-success" style="margin-top: 8px">{{ createUserSuccess }}</div>
        </div>

        <!-- Users Table -->
        <div v-if="users.length > 0" class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Email</th>
                <th>Name</th>
                <th>Role</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in users" :key="user._id || user.id">
                <td>{{ user.userId || '-' }}</td>
                <td>
                  <input v-if="editingUserId === (user._id || user.id)"
                         class="input-field" v-model="editUserData.email" style="width: 180px" />
                  <span v-else>{{ user.email }}</span>
                </td>
                <td>
                  <input v-if="editingUserId === (user._id || user.id)"
                         class="input-field" v-model="editUserData.name" style="width: 120px" />
                  <span v-else>{{ user.name || '-' }}</span>
                </td>
                <td>
                  <select v-if="editingUserId === (user._id || user.id)"
                          class="input-field" v-model="editUserData.role" style="width: 100px">
                    <option value="student">student</option>
                    <option value="po">po</option>
                    <option value="admin">admin</option>
                  </select>
                  <span v-else :class="['role-badge', `role-${user.role}`]">{{ user.role }}</span>
                </td>
                <td>{{ formatDate(user.createdAt) }}</td>
                <td>
                  <div class="table-actions">
                    <template v-if="editingUserId === (user._id || user.id)">
                      <button class="btn-sm btn-primary" @click="saveUserEdit" :disabled="savingUser">
                        {{ savingUser ? '…' : 'Save' }}
                      </button>
                      <button class="btn-sm btn-outline" @click="showPasswordChange = !showPasswordChange">
                        <svg class="btn-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                      </button>
                      <button class="btn-sm btn-outline" @click="cancelUserEdit">Cancel</button>
                    </template>
                    <template v-else>
                      <button class="btn-sm btn-outline" @click="startUserEdit(user)">
                        <svg class="btn-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        Edit
                      </button>
                      <button class="btn-sm btn-danger" @click="deleteUser(user)" :disabled="deletingUserId === (user._id || user.id)">
                        <svg class="btn-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                      </button>
                    </template>
                  </div>
                  <!-- Password Change Row -->
                  <div v-if="editingUserId === (user._id || user.id) && showPasswordChange" class="password-row">
                    <input class="input-field" type="password" v-model="editUserData.newPassword"
                           placeholder="New Password" style="width: 160px" />
                    <span class="help-text">Leave blank to keep current</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else-if="!usersLoading" class="empty-state">
          Click "Load Users" to view all users in the system.
        </div>
        <div v-if="userError" class="alert-error" style="margin-top: 8px">{{ userError }}</div>
        <div v-if="userSuccess" class="alert-success" style="margin-top: 8px">{{ userSuccess }}</div>
      </div>

      <!-- TAB: Import (shown separately when tab is 'import') -->
      <div v-if="activeTab === 'import'" class="tab-content-grid">
        <div class="section-card">
          <div class="section-title">Import Students from Excel</div>
          <div class="help-text">
            Upload a .xlsx file. Required columns: <strong>studentName, studentId, organization, position</strong>.
            Optional: studentEmail, programme, duration, hoursPerWeek, supervisorName, supervisorEmail, description.
          </div>

          <div class="inline-field">
            <label class="form-label" style="margin: 0; white-space: nowrap">Academic Year:</label>
            <input class="input-field" v-model="importYear" placeholder="e.g. 2024-2025" style="width: 140px" />
          </div>

          <input type="file" accept=".xlsx,.xls" @change="onFileChange" class="input-field file-input" />

          <div v-if="importFile" class="help-text" style="margin: 4px 0">
            Selected: {{ importFile.name }}
          </div>

          <button class="btn-primary btn-full" @click="importExcel" :disabled="!importFile || importLoading">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            {{ importLoading ? 'Importing…' : 'Import' }}
          </button>

          <div v-if="importResult" style="margin-top: 12px">
            <div class="alert-success" v-if="importResult.success">
              Imported {{ importResult.inserted }} rows, skipped {{ importResult.skipped }}.
            </div>
            <div v-if="importResult.errors && importResult.errors.length" class="alert-error">
              {{ importResult.errors.length }} row(s) had errors.
            </div>
          </div>
        </div>

        <div class="section-card">
          <div class="section-title">Send Bulk Notification</div>
          <div class="form-row">
            <label class="form-label">To (comma-separated emails)</label>
            <input class="input-field" v-model="bulkEmailTo" placeholder="student@email.com, ..." />
          </div>
          <div class="form-row">
            <label class="form-label">Subject</label>
            <input class="input-field" v-model="bulkEmailSubject" placeholder="Subject" />
          </div>
          <div class="form-row">
            <label class="form-label">Message</label>
            <textarea class="input-field" v-model="bulkEmailBody" rows="4" style="resize: vertical" placeholder="Email body…"></textarea>
          </div>
          <button class="btn-primary btn-full" @click="sendBulkEmail" :disabled="bulkSending">
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            {{ bulkSending ? 'Sending…' : 'Send Email' }}
          </button>
          <div v-if="bulkEmailResult" class="alert-success" style="margin-top: 8px">{{ bulkEmailResult }}</div>
          <div v-if="bulkEmailError"  class="alert-error"   style="margin-top: 8px">{{ bulkEmailError }}</div>
        </div>
      </div>

    </div>
  </div>
</template>

<script>
import { createApiUrl } from '@/config/api.js';
import { authStore } from '@/store/auth.js';

const EDITABLE_FIELDS = [
  { key: 'studentName',     label: 'Student Name' },
  { key: 'studentId',       label: 'Student ID' },
  { key: 'studentEmail',    label: 'Student Email' },
  { key: 'programme',       label: 'Programme' },
  { key: 'organization',    label: 'Organization' },
  { key: 'position',        label: 'Position' },
  { key: 'duration',        label: 'Duration' },
  { key: 'hoursPerWeek',    label: 'Hours/Week' },
  { key: 'supervisorName',  label: 'Supervisor Name' },
  { key: 'supervisorEmail', label: 'Supervisor Email' },
  { key: 'academicYear',    label: 'Academic Year' },
  { key: 'startDate',       label: 'Start Date' },
  { key: 'endDate',         label: 'End Date' },
  { key: 'status',          label: 'Status' },
];

const PHASE2_FIELDS = [
  { key: 'phase2Status',          label: 'Phase 2 Status' },
  { key: 'phase2UploadedFile',    label: 'Phase 2 File', readonly: true },
  { key: 'phase2ReviewedBy',      label: 'Reviewed By', readonly: true },
  { key: 'phase2ReviewedByEmail', label: 'Reviewer Email', readonly: true },
];

export default {
  name: 'AdminPanel',
  data() {
    return {
      logoUrl: '/hkbu-logo.png',
      stats:             null,
      activeTab:         'submissions',
      // Edit record
      editId:            '',
      editRecord:        null,
      editableFields:    EDITABLE_FIELDS,
      phase2Fields:      PHASE2_FIELDS,
      editLoading:       false,
      editError:         '',
      editSuccess:       '',
      saving:            false,
      deleting:          false,
      emailSending:      false,
      // Import
      importFile:        null,
      importYear:        '',
      importLoading:     false,
      importResult:      null,
      // Bulk email
      bulkEmailTo:       '',
      bulkEmailSubject:  '',
      bulkEmailBody:     '',
      bulkSending:       false,
      bulkEmailResult:   '',
      bulkEmailError:    '',
      // User management
      users:             [],
      usersLoading:      false,
      showCreateUser:    false,
      newUser:           { email: '', password: '', name: '', role: '', userId: '' },
      creatingUser:      false,
      createUserError:   '',
      createUserSuccess: '',
      editingUserId:     null,
      editUserData:      { email: '', name: '', role: '', newPassword: '' },
      savingUser:        false,
      deletingUserId:    null,
      showPasswordChange: false,
      userError:         '',
      userSuccess:       '',
    };
  },
  async created() {
    await this.loadStats();
  },
  methods: {
    async loadStats() {
      try {
        const res  = await fetch(createApiUrl('/api/admin/stats'));
        this.stats = await res.json();
      } catch (e) { console.error('[admin] stats error', e); }
    },

    async loadEditRecord() {
      if (!this.editId.trim()) return;
      this.editLoading = true;
      this.editError   = '';
      this.editSuccess = '';
      this.editRecord  = null;
      try {
        const res  = await fetch(createApiUrl(`/api/submission/${this.editId.trim()}`));
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Not found');
        this.editRecord = { ...data };
      } catch (e) {
        this.editError = e.message;
      } finally {
        this.editLoading = false;
      }
    },

    async saveEdit() {
      if (!this.editRecord) return;
      this.saving      = true;
      this.editError   = '';
      this.editSuccess = '';
      try {
        const id  = this.editRecord._id || this.editRecord.id;
        const res = await fetch(createApiUrl(`/api/submission/${id}`), {
          method:  'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(this.editRecord),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Save failed');
        this.editSuccess = '✅ Record updated successfully.';
        this.editRecord  = { ...(data.submission || data) };
        await this.loadStats();
      } catch (e) {
        this.editError = e.message;
      } finally {
        this.saving = false;
      }
    },

    clearEdit() {
      this.editRecord  = null;
      this.editId      = '';
      this.editError   = '';
      this.editSuccess = '';
    },

    async deleteSubmission() {
      if (!this.editRecord) return;
      const id = this.editRecord._id || this.editRecord.id;
      if (!confirm(`Are you sure you want to DELETE this submission for ${this.editRecord.studentName} (${this.editRecord.studentId})?\n\nThis action cannot be undone!`)) {
        return;
      }
      this.deleting    = true;
      this.editError   = '';
      this.editSuccess = '';
      try {
        const res = await fetch(createApiUrl(`/api/submission/${id}`), { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Delete failed');
        this.editSuccess = '🗑 Record deleted successfully.';
        this.editRecord  = null;
        this.editId      = '';
        await this.loadStats();
      } catch (e) {
        this.editError = e.message;
      } finally {
        this.deleting = false;
      }
    },

    async sendEmailToStudent() {
      const to = this.editRecord?.studentEmail;
      if (!to) return;
      const subject = prompt('Email subject:', 'Internship Application Update');
      if (!subject) return;
      const body = prompt('Email body:', this.editRecord.teacherMessage || '');
      if (!body) return;
      this.emailSending = true;
      try {
        const res = await fetch(createApiUrl('/api/admin/send-email'), {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ to, subject, body }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        alert('✅ Email sent to ' + to);
      } catch (e) {
        alert('❌ Email error: ' + e.message);
      } finally {
        this.emailSending = false;
      }
    },

    onFileChange(e) {
      this.importFile   = e.target.files[0] || null;
      this.importResult = null;
    },

    async importExcel() {
      if (!this.importFile) return;
      this.importLoading = true;
      this.importResult  = null;
      try {
        const fd = new FormData();
        fd.append('file', this.importFile);
        if (this.importYear) fd.append('academicYear', this.importYear);
        const res  = await fetch(createApiUrl('/api/admin/import-students'), { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Import failed');
        this.importResult = data;
        await this.loadStats();
      } catch (e) {
        this.importResult = { success: false, errors: [{ reason: e.message }] };
      } finally {
        this.importLoading = false;
      }
    },

    async sendBulkEmail() {
      if (!this.bulkEmailTo || !this.bulkEmailSubject || !this.bulkEmailBody) {
        this.bulkEmailError = 'Please fill in all fields.';
        return;
      }
      this.bulkSending    = true;
      this.bulkEmailResult = '';
      this.bulkEmailError  = '';
      const addresses = this.bulkEmailTo.split(',').map(s => s.trim()).filter(Boolean);
      let sent = 0, failed = 0;
      for (const to of addresses) {
        try {
          const res = await fetch(createApiUrl('/api/admin/send-email'), {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ to, subject: this.bulkEmailSubject, body: this.bulkEmailBody }),
          });
          if (res.ok) sent++; else failed++;
        } catch { failed++; }
      }
      this.bulkSending     = false;
      this.bulkEmailResult = `Sent ${sent}/${addresses.length} email(s).${failed ? ` ${failed} failed.` : ''}`;
    },

    // ─── User Management Methods ─────────────────────────────────────────────────

    async loadUsers() {
      this.usersLoading = true;
      this.userError    = '';
      this.userSuccess  = '';
      try {
        const res  = await fetch(createApiUrl('/api/users'));
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load users');
        this.users = data;
      } catch (e) {
        this.userError = e.message;
      } finally {
        this.usersLoading = false;
      }
    },

    async createUser() {
      if (!this.newUser.email || !this.newUser.password || !this.newUser.role) {
        this.createUserError = 'Email, password, and role are required.';
        return;
      }

      const normalizedUserId = (this.newUser.userId || '').trim();
      if (normalizedUserId && !/^\d{8}$/.test(normalizedUserId)) {
        this.createUserError = 'User ID must be exactly 8 digits.';
        return;
      }

      this.creatingUser      = true;
      this.createUserError   = '';
      this.createUserSuccess = '';
      try {
        const payload = {
          email: this.newUser.email,
          password: this.newUser.password,
          name: this.newUser.name,
          role: this.newUser.role,
        };
        if (normalizedUserId) payload.userId = normalizedUserId;

        const res = await fetch(createApiUrl('/api/users'), {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create user');
        this.createUserSuccess = `✅ User "${this.newUser.email}" created successfully! User ID: ${data?.user?.userId || '-'}`;
        this.newUser = { email: '', password: '', name: '', role: '', userId: '' };
        await this.loadUsers();
        await this.loadStats();
      } catch (e) {
        this.createUserError = e.message;
      } finally {
        this.creatingUser = false;
      }
    },

    startUserEdit(user) {
      this.editingUserId  = user._id || user.id;
      this.editUserData   = { 
        email: user.email, 
        name:  user.name || '', 
        role:  user.role,
        newPassword: ''
      };
      this.showPasswordChange = false;
      this.userError   = '';
      this.userSuccess = '';
    },

    cancelUserEdit() {
      this.editingUserId  = null;
      this.editUserData   = { email: '', name: '', role: '', newPassword: '' };
      this.showPasswordChange = false;
    },

    async saveUserEdit() {
      this.savingUser  = true;
      this.userError   = '';
      this.userSuccess = '';
      try {
        const payload = {
          email: this.editUserData.email,
          name:  this.editUserData.name,
          role:  this.editUserData.role,
        };
        if (this.editUserData.newPassword) {
          payload.password = this.editUserData.newPassword;
        }
        const res = await fetch(createApiUrl(`/api/users/${this.editingUserId}`), {
          method:  'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update user');
        this.userSuccess = `✅ User updated successfully!`;
        this.cancelUserEdit();
        await this.loadUsers();
      } catch (e) {
        this.userError = e.message;
      } finally {
        this.savingUser = false;
      }
    },

    async deleteUser(user) {
      const userId = user._id || user.id;
      if (!confirm(`Are you sure you want to DELETE user "${user.email}" (${user.role})?\n\nThis action cannot be undone!`)) {
        return;
      }
      this.deletingUserId = userId;
      this.userError      = '';
      this.userSuccess    = '';
      try {
        const res = await fetch(createApiUrl(`/api/users/${userId}`), { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to delete user');
        this.userSuccess = `🗑 User "${user.email}" deleted successfully!`;
        await this.loadUsers();
        await this.loadStats();
      } catch (e) {
        this.userError = e.message;
      } finally {
        this.deletingUserId = null;
      }
    },

    formatDate(dateStr) {
      if (!dateStr) return '-';
      return new Date(dateStr).toLocaleDateString();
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
.nav-link-logout { color: var(--color-foreground-secondary); }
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

/* ── Stats row ────────────────────────────────────────────────────────── */
.stats-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, max-content));
  gap: 12px;
}
.stat-card {
  background: #fff;
  border-radius: var(--radius-lg);
  padding: 16px 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  border-left: 4px solid var(--color-primary);
}
.stat-card-users    { border-left-color: #8b5cf6; }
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

/* ── Section cards ────────────────────────────────────────────────────── */
.section-card {
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--color-foreground);
  padding-bottom: 10px;
  border-bottom: 2px solid var(--color-border);
  letter-spacing: -0.01em;
  display: flex;
  align-items: center;
  gap: 8px;
}
.section-title-icon { width: 18px; height: 18px; }

.subsection {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.subsection-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-foreground);
  margin-bottom: 4px;
}

/* ── Tab content layout ───────────────────────────────────────────────── */
.tab-content-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  align-items: start;
}

/* ── Form elements ────────────────────────────────────────────────────── */
.search-row {
  display: flex;
  gap: 8px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.phase-heading {
  font-size: 14px;
  font-weight: 700;
  color: var(--color-primary, #0066cc);
  margin: 18px 0 8px;
  padding-bottom: 6px;
  border-bottom: 2px solid var(--color-primary, #0066cc);
}
.phase-heading:first-of-type {
  margin-top: 8px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-foreground-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.input-field {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 8px 12px;
  font-size: 13px;
  background: #fff;
  color: var(--color-foreground);
  outline: none;
  transition: all 0.15s;
}
.input-field:focus {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(0,102,204,0.1);
}

.file-input { padding: 6px 12px; }

.inline-field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.help-text {
  font-size: 12px;
  color: var(--color-foreground-secondary);
  line-height: 1.5;
}

.empty-state {
  color: var(--color-foreground-secondary);
  font-size: 13px;
  padding: 16px 0;
}

/* ── Buttons ──────────────────────────────────────────────────────────── */
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: var(--color-primary);
  color: #fff;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  transition: all 0.15s;
}
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary:hover:not(:disabled) { background: #0055aa; box-shadow: 0 2px 4px rgba(0,102,204,0.25); }

.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: #fff;
  color: var(--color-primary);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s;
}
.btn-secondary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-secondary:hover:not(:disabled) { background: #f0f7ff; }

.btn-outline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: #fff;
  color: var(--color-foreground);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s;
}
.btn-outline:hover { background: var(--color-background-secondary); }

.btn-danger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: #fff;
  color: #dc2626;
  border: 1px solid #fca5a5;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s;
}
.btn-danger:hover { background: #fef2f2; border-color: #dc2626; }
.btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-full { width: 100%; justify-content: center; }

.btn-icon { width: 15px; height: 15px; flex-shrink: 0; }
.btn-icon-sm { width: 13px; height: 13px; flex-shrink: 0; }

.btn-sm {
  padding: 5px 12px;
  font-size: 12px;
  border-radius: var(--radius-sm);
}
.btn-sm.btn-primary {
  background: var(--color-primary);
  color: #fff;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.btn-sm.btn-outline {
  background: #fff;
  color: var(--color-foreground-secondary);
  border: 1px solid var(--color-border);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.btn-sm.btn-danger {
  background: #fff;
  color: #dc2626;
  border: 1px solid #fca5a5;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.btn-sm:hover { opacity: 0.85; }
.btn-sm:disabled { opacity: 0.5; cursor: not-allowed; }

/* ── Action rows ──────────────────────────────────────────────────────── */
.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 4px;
}

.table-actions {
  display: flex;
  gap: 6px;
  flex-wrap: nowrap;
}

.password-row {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* ── Create user card ─────────────────────────────────────────────────── */
.create-user-card {
  padding: 16px 20px;
  background: #f8fafc;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

/* ── Data table ───────────────────────────────────────────────────────── */
.table-wrap { overflow-x: auto; }

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.data-table th,
.data-table td {
  padding: 10px 14px;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
}
.data-table th {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-foreground-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  background: #f8fafc;
}
.data-table tr:hover {
  background: #f8fafc;
}

/* ── Role badges ──────────────────────────────────────────────────────── */
.role-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.02em;
}
.role-student { background: #dbeafe; color: #1e40af; }
.role-po      { background: #ffedd5; color: #c2410c; }
.role-admin   { background: #fce7f3; color: #be185d; }

/* ── Alerts ───────────────────────────────────────────────────────────── */
.alert-error {
  padding: 10px 14px;
  background: #fef2f2;
  border: 1px solid #fca5a5;
  color: #991b1b;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-success {
  padding: 10px 14px;
  background: #f0fdf4;
  border: 1px solid #86efac;
  color: #166534;
  border-radius: var(--radius-md);
  font-size: 13px;
}

/* ── Responsive ───────────────────────────────────────────────────────── */
@media (max-width: 900px) {
  .stats-row { grid-template-columns: repeat(3, 1fr); }
  .tab-content-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .dashboard-container { padding: var(--spacing-md); }
  .top-nav-inner { padding: 0 var(--spacing-md); }
  .stats-row { grid-template-columns: repeat(2, 1fr); }
  .section-card { padding: 16px; }
  .form-grid { grid-template-columns: 1fr; }
  .action-row { flex-direction: column; }
  .action-row button { width: 100%; justify-content: center; }
}
</style>
