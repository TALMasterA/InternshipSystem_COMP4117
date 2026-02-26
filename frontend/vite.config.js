import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // 載入環境變量
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': resolve(__dirname, './src')
      }
    },
    build: {
      outDir: 'dist',
      sourcemap: mode === 'development',
      minify: mode === 'production' ? 'esbuild' : false
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          // 開發環境時代理到本地後端
          target: env.VITE_API_BASE_URL || 'http://localhost:5004',
          changeOrigin: true,
          secure: false,
          // 保持 /api 前綴
          rewrite: (path) => path.replace(/^\/api/, '/api')
        },
        '/uploads': {
          // Proxy uploaded files to backend
          target: env.VITE_API_BASE_URL || 'http://localhost:5004',
          changeOrigin: true,
          secure: false
        }
      }
    },
    // 環境變量前綴配置
    envPrefix: 'VITE_'
  }
})
