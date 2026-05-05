import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        secure: false,
        // This ensures /api/state goes to http://127.0.0.1:3001/api/state
        rewrite: (path) => path
      }
    }
  }
})
