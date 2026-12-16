import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 9002,
      strictPort: true,
      fs: { allow: [__dirname, path.resolve(__dirname, '../shared')] },
      cors: { origin: /^https?:\/\/(localhost|127\.0\.0\.1):9000$/ },

    proxy: {
      '/mainapi': {
        target: process.env.VITE_API_URL || 'http://127.0.0.1:8051',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/mainapi/, ''),
      },
      '/api': {
        target: process.env.VITE_API_URL || 'http://127.0.0.1:8051',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  plugins: [vue()],
})
