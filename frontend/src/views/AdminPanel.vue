<template>
  <div class="admin-container">
    <!-- Header -->
    <div class="header-bar">
      <div style="font-size: 20px; font-weight: 600">Admin Panel</div>
      <div style="display: flex; gap: 16px; align-items: center; font-size: 13px">
        <span style="cursor: pointer; color: var(--color-primary)" @click="$router.push('/po-dashboard')">← PO Dashboard</span>
        <span style="cursor: pointer; color: var(--color-primary)" @click="logout">Logout</span>
      </div>
    </div>

    <!-- Stats -->
    <div v-if="stats" style="display: flex; gap: 16px; flex-wrap: wrap">
      <div class="stat-card">
        <div class="stat-num">{{ stats.total }}</div>
        <div class="stat-label">Total Submissions</div>
      </div>
      <div class="stat-card stat-pending">
        <div class="stat-num">{{ stats.pending }}</div>
        <div class="stat-label">Pending</div>
      </div>
      <div class="stat-card stat-approved">
        <div class="stat-num">{{ stats.approved }}</div>
        <div class="stat-label">Approved</div>
      </div>
      <div class="stat-card stat-rejected">
        <div class="stat-num">{{ stats.rejected }}</div>
        <div class="stat-label">Rejected</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">{{ stats.users }}</div>
        <div class="stat-label">Users</div>
      </div>
    </div>

    <!-- Tab Navigation -->
    <div class="tab-nav">
      <button :class="['tab-btn', { active: activeTab === 'submissions' }]" @click="activeTab = 'submissions'">
        📄 Manage Submissions
      </button>
      <button :class="['tab-btn', { active: activeTab === 'users' }]" @click="activeTab = 'users'; loadUsers()">
        👤 Manage Users
      </button>
      <button :class="['tab-btn', { active: activeTab === 'import' }]" @click="activeTab = 'import'">
        📥 Import & Email
      </button>
    </div>

    <!-- TAB: Submissions Management -->
    <div v-if="activeTab === 'submissions'" style="display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap">

      <!-- LEFT: Edit Submission -->
      <div class="panel-card" style="flex: 1; min-width: 320px">
        <div class="panel-title">Edit Submission Record</div>

        <div style="display: flex; gap: 8px; margin-bottom: 16px">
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

          <div style="display: flex; gap: 8px; margin-top: 12px">
            <button class="btn-primary" @click="saveEdit" :disabled="saving">
              {{ saving ? 'Saving…' : 'Save Changes' }}
            </button>
            <button class="btn-secondary" @click="sendEmailToStudent" :disabled="emailSending || !editRecord.studentEmail">
              {{ emailSending ? 'Sending…' : '✉ Email Student' }}
            </button>
            <button class="btn-danger" @click="deleteSubmission" :disabled="deleting">
              {{ deleting ? 'Deleting…' : '🗑 Delete' }}
            </button>
            <button class="btn-secondary" @click="clearEdit">Clear</button>
          </div>
        </template>
      </div>

      <!-- RIGHT: Excel Import + Email -->
      <div class="panel-card" style="flex: 1; min-width: 280px">
        <div class="panel-title">Import Students from Excel</div>
        <div style="font-size: 12px; color: var(--color-foreground-secondary); margin-bottom: 12px">
          Upload a .xlsx file. Required columns: <strong>studentName, studentId, organization, position</strong>.
          Optional: studentEmail, programme, duration, hoursPerWeek, supervisorName, supervisorEmail, description.
        </div>

        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px">
          <label class="form-label" style="margin: 0; white-space: nowrap">Academic Year:</label>
          <input class="input-field" v-model="importYear" placeholder="e.g. 2024-2025" style="width: 130px" />
        </div>

        <input type="file" accept=".xlsx,.xls" @change="onFileChange" class="input-field" style="padding: 6px" />

        <div v-if="importFile" style="font-size: 12px; margin: 8px 0; color: var(--color-foreground-secondary)">
          Selected: {{ importFile.name }}
        </div>

        <button class="btn-primary" @click="importExcel" :disabled="!importFile || importLoading" style="margin-top: 8px; width: 100%">
          {{ importLoading ? 'Importing…' : '📥 Import' }}
        </button>

        <div v-if="importResult" style="margin-top: 12px">
          <div class="alert-success" v-if="importResult.success">
            ✅ Imported {{ importResult.inserted }} rows, skipped {{ importResult.skipped }}.
          </div>
          <div v-if="importResult.errors && importResult.errors.length" class="alert-error">
            {{ importResult.errors.length }} row(s) had errors.
          </div>
        </div>

        <!-- Bulk Email Section -->
        <div style="margin-top: 24px">
          <div class="panel-title" style="margin-bottom: 8px">Send Bulk Notification</div>
          <div class="form-row">
            <label class="form-label">To (comma-separated emails)</label>
            <input class="input-field" v-model="bulkEmailTo" placeholder="student@email.com, ..." />
          </div>
          <div class="form-row" style="margin-top: 8px">
            <label class="form-label">Subject</label>
            <input class="input-field" v-model="bulkEmailSubject" placeholder="Subject" />
          </div>
          <div class="form-row" style="margin-top: 8px">
            <label class="form-label">Message</label>
            <textarea class="input-field" v-model="bulkEmailBody" rows="4" style="resize: vertical" placeholder="Email body…"></textarea>
          </div>
          <button class="btn-primary" @click="sendBulkEmail" :disabled="bulkSending" style="margin-top: 8px; width: 100%">
            {{ bulkSending ? 'Sending…' : '✉ Send Email' }}
          </button>
          <div v-if="bulkEmailResult" class="alert-success" style="margin-top: 8px">{{ bulkEmailResult }}</div>
          <div v-if="bulkEmailError"  class="alert-error"   style="margin-top: 8px">{{ bulkEmailError }}</div>
        </div>
      </div>
    </div>

    <!-- USER MANAGEMENT SECTION -->
    <div class="panel-card" style="margin-top: 24px">
      <div class="panel-title">👤 User Management</div>
      
      <div style="display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap">
        <button class="btn-primary" @click="loadUsers" :disabled="usersLoading">
          {{ usersLoading ? 'Loading…' : '🔄 Load Users' }}
        </button>
        <button class="btn-secondary" @click="showCreateUser = !showCreateUser">
          {{ showCreateUser ? '✕ Cancel' : '➕ Create User' }}
        </button>
      </div>

      <!-- Create New User Form -->
      <div v-if="showCreateUser" class="create-user-form" style="margin-bottom: 16px; padding: 16px; background: var(--color-background-secondary); border-radius: var(--radius-md)">
        <div style="font-weight: 600; margin-bottom: 12px">Create New User</div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px">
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
            {{ creatingUser ? 'Creating…' : '✅ Create User' }}
          </button>
        </div>
        <div v-if="createUserError" class="alert-error" style="margin-top: 8px">{{ createUserError }}</div>
        <div v-if="createUserSuccess" class="alert-success" style="margin-top: 8px">{{ createUserSuccess }}</div>
      </div>

      <!-- Users Table -->
      <div v-if="users.length > 0" style="overflow-x: auto">
        <table class="users-table">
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
                <div style="display: flex; gap: 6px; flex-wrap: nowrap">
                  <template v-if="editingUserId === (user._id || user.id)">
                    <button class="btn-sm btn-primary" @click="saveUserEdit" :disabled="savingUser">
                      {{ savingUser ? '…' : '💾 Save' }}
                    </button>
                    <button class="btn-sm btn-secondary" @click="showPasswordChange = !showPasswordChange">
                      🔑
                    </button>
                    <button class="btn-sm btn-secondary" @click="cancelUserEdit">Cancel</button>
                  </template>
                  <template v-else>
                    <button class="btn-sm btn-secondary" @click="startUserEdit(user)">✏️ Edit</button>
                    <button class="btn-sm btn-danger" @click="deleteUser(user)" :disabled="deletingUserId === (user._id || user.id)">
                      {{ deletingUserId === (user._id || user.id) ? '…' : '🗑' }}
                    </button>
                  </template>
                </div>
                <!-- Password Change Row -->
                <div v-if="editingUserId === (user._id || user.id) && showPasswordChange" style="margin-top: 8px">
                  <input class="input-field" type="password" v-model="editUserData.newPassword" 
                         placeholder="New Password" style="width: 140px; margin-right: 6px" />
                  <span style="font-size: 11px; color: var(--color-foreground-secondary)">Leave blank to keep current</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else-if="!usersLoading" style="color: var(--color-foreground-secondary); font-size: 13px">
        Click "Load Users" to view all users in the system.
      </div>
      <div v-if="userError" class="alert-error" style="margin-top: 8px">{{ userError }}</div>
      <div v-if="userSuccess" class="alert-success" style="margin-top: 8px">{{ userSuccess }}</div>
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

export default {
  name: 'AdminPanel',
  data() {
    return {
      stats:             null,
      activeTab:         'submissions',
      // Edit record
      editId:            '',
      editRecord:        null,
      editableFields:    EDITABLE_FIELDS,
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
.admin-container {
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

.stat-card {
  flex: 1;
  min-width: 100px;
  background: var(--color-background-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--spacing-md);
  text-align: center;
}
.stat-num          { font-size: 28px; font-weight: 700; color: var(--color-foreground); }
.stat-label        { font-size: 12px; color: var(--color-foreground-secondary); margin-top: 4px; }
.stat-pending  .stat-num { color: #ad6f00; }
.stat-approved .stat-num { color: #137333; }
.stat-rejected .stat-num { color: #a8071a; }

.panel-card {
  background: var(--color-background);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-foreground);
  margin-bottom: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--color-foreground-secondary);
}

.input-field {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 7px 10px;
  font-size: 13px;
  background: white;
  color: var(--color-foreground);
}

.btn-primary {
  padding: 8px 16px;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-primary:hover:not(:disabled) { opacity: 0.85; }

.btn-secondary {
  padding: 8px 16px;
  background: white;
  color: var(--color-primary);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
}
.btn-secondary:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-danger {
  padding: 8px 16px;
  background: white;
  color: #dc3545;
  border: 1px solid #dc3545;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 13px;
}

.btn-sm {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: var(--radius-sm);
}
.btn-sm.btn-primary {
  background: var(--color-primary);
  color: white;
  border: none;
}
.btn-sm.btn-secondary {
  background: white;
  color: var(--color-primary);
  border: 1px solid var(--color-border);
}
.btn-sm.btn-danger {
  background: white;
  color: #dc3545;
  border: 1px solid #dc3545;
}
.btn-sm:hover { opacity: 0.85; cursor: pointer; }
.btn-sm:disabled { opacity: 0.5; cursor: not-allowed; }

.users-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.users-table th,
.users-table td {
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid var(--color-border);
}
.users-table th {
  background: var(--color-background-secondary);
  font-weight: 600;
  color: var(--color-foreground-secondary);
}
.users-table tr:hover {
  background: var(--color-background-secondary);
}

.role-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}
.role-student { background: #e3f2fd; color: #1565c0; }
.role-po      { background: #fff3e0; color: #e65100; }
.role-admin   { background: #fce4ec; color: #c2185b; }

.alert-error   { padding: 10px 14px; background: #fff1f0; border: 1px solid #f5c2c2; color: #a8071a; border-radius: var(--radius-md); font-size: 13px; }
.alert-success { padding: 10px 14px; background: #e6f4ea; border: 1px solid #a7e1b8; color: #137333; border-radius: var(--radius-md); font-size: 13px; }
</style>
