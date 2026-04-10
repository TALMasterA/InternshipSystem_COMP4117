<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <img :src="logoUrl" alt="Hong Kong Baptist University" class="login-logo" />
        <div class="login-title">Internship System</div>
        <div class="login-subtitle">HSWB3005 Summer Internship</div>
      </div>

      <div class="form-fields">
        <div class="field-group">
          <label class="field-label">Email Address</label>
          <input type="email" class="input-field" v-model="email" />
        </div>
        <div class="field-group">
          <label class="field-label">Password</label>
          <input type="password" class="input-field" v-model="password" />
        </div>
      </div>

      <div v-if="errorMessage" class="error-message">
        {{ errorMessage }}
      </div>

      <button class="login-btn" @click="handleLogin" :disabled="isLoading">
        {{ isLoading ? "Logging in..." : "Login" }}
      </button>
    </div>
  </div>
</template>

<script>
import { login } from '@/services/auth.service.js';
import { authStore } from '@/store/auth.js';

export default {
  name: 'Login',
  data() {
    return {
      email: '',
      password: '',
      logoUrl: '/hkbu-logo-full.webp',
      errorMessage: '',
      isLoading: false,
    };
  },
  methods: {
    async handleLogin() {
      this.errorMessage = '';

      if (!this.email || !this.password) {
        this.errorMessage = 'Please enter email and password';
        return;
      }

      this.isLoading = true;

      try {
        const data = await login(this.email, this.password);

        authStore.login(data.role, data.email, data.name, data.userId);

        if (authStore.role === 'admin') {
          this.$router.push('/admin');
        } else if (authStore.isPO) {
          this.$router.push('/po-dashboard');
        } else {
          this.$router.push('/student-dashboard');
        }
      } catch (error) {
        this.errorMessage = error.message || 'Network error. Please try again.';
      } finally {
        this.isLoading = false;
      }
    },
  },
};
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.55)), url('/login-bg-campus.webp') center/cover no-repeat;
  background-attachment: fixed;
}

.login-card {
  width: 420px;
  background-color: #fff;
  border-radius: 12px;
  padding: 36px 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.18);
}

/* ── Header ─────────────────────────────────────────────── */
.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.login-logo {
  height: 64px;
  width: auto;
  object-fit: contain;
}
.login-title {
  color: #1a1a1a;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.login-subtitle {
  color: #666;
  font-size: 13px;
}

/* ── Form Fields ────────────────────────────────────────── */
.form-fields {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field-label {
  color: #333;
  font-size: 13px;
  font-weight: 500;
}

.input-field {
  width: 100%;
  height: 42px;
  background-color: #f8f9fa;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  padding: 0 14px;
  box-sizing: border-box;
  font-family: "Inter", sans-serif;
  font-size: 14px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.input-field:focus {
  outline: none;
  border-color: #0066cc;
  box-shadow: 0 0 0 3px rgba(0,102,204,0.1);
  background-color: #fff;
}

/* ── Error ──────────────────────────────────────────────── */
.error-message {
  color: #d32f2f;
  font-size: 13px;
  padding: 10px 14px;
  background-color: #ffebee;
  border-radius: 8px;
  border-left: 3px solid #d32f2f;
}

/* ── Button ─────────────────────────────────────────────── */
.login-btn {
  width: 100%;
  height: 44px;
  background-color: #0066cc;
  border: none;
  border-radius: 8px;
  color: white;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 14px;
  transition: background-color 0.15s;
}
.login-btn:hover:not(:disabled) {
  background-color: #0052a3;
}
.login-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* ── Responsive ─────────────────────────────────────────── */
@media (max-width: 480px) {
  .login-card {
    width: calc(100% - 32px);
    padding: 28px 20px;
  }
  .login-logo {
    height: 48px;
  }
}
</style>
