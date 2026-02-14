<template>
    <div class="login-container">
        <div class="login-card">
            <div class="flex-column align-center" style="gap: var(--spacing-sm)">
                <div style="color: var(--color-foreground); font-size: 24px; font-weight: 600;">Internship System</div>
                <div style="color: var(--color-foreground-secondary); font-size: 12px;">HSWB3005 Summer Internship</div>
            </div>

            <div class="flex-column" style="gap: var(--spacing-md)">
                <div class="flex-column" style="gap: 4px;">
                    <label style="color: var(--color-foreground); font-size: 13px; font-weight: 500;">Email Address</label>
                    <input type="email" class="input-field" v-model="email">
                </div>
                <div class="flex-column" style="gap: 4px;">
                    <label style="color: var(--color-foreground); font-size: 13px; font-weight: 500;">Password</label>
                    <input type="password" class="input-field" v-model="password">
                </div>
            </div>

            <div v-if="errorMessage" style="color: red; font-size: 12px; padding: 8px; background-color: #ffe6e6; border-radius: 4px;">
                {{ errorMessage }}
            </div>

            <button class="login-btn" @click="handleLogin" :disabled="isLoading">
                {{ isLoading ? 'Logging in...' : 'Login' }}
            </button>
        </div>
    </div>
</template>

<script>
export default {
    name: 'Login',
    data() {
        return {
            email: '',
            password: '',
            errorMessage: '',
            isLoading: false
        }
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
                const response = await fetch('http://localhost:5000/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: this.email, password: this.password })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    if (data.role === 'po') {
                        this.$router.push('/po-dashboard');
                    } else {
                        this.$router.push('/student-dashboard');
                    }
                } else {
                    this.errorMessage = data.error || 'Login failed';
                }
            } catch (error) {
                this.errorMessage = 'Network error. Please try again.';
                console.error(error);
            } finally {
                this.isLoading = false;
            }
        }
    }
}
</script>

<style scoped>
.login-container {
    height: 100vh;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: var(--spacing-xl);
    background-color: var(--color-background);
}

.login-card {
    width: 400px;
    background-color: var(--color-background);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    padding: var(--spacing-lg);
    display: flex;
    flex-direction: column;
    gap: var(--spacing-lg);
}

.input-field {
    width: 100%;
    height: 40px;
    background-color: var(--color-background-secondary);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: 0 12px;
    box-sizing: border-box;
    font-family: 'Inter', sans-serif;
}

.login-btn {
    width: 100%;
    height: 44px;
    background-color: var(--color-primary);
    border: none;
    border-radius: var(--radius-md);
    color: white;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 14px;
}

.login-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}
</style>
