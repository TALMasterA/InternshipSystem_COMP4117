import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        // Proxy to backend. Adjust port if your backend runs on a different port.
        target: 'http://localhost:5002',
        changeOrigin: true,
        secure: false,
        // keep the /api prefix when proxying
        rewrite: (path) => path.replace(/^\/api/, '/api')
      }
    }
  }
})
