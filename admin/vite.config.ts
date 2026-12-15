import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import monacoEditorPlugin from 'vite-plugin-monaco-editor'
import path from 'path'

const monacoEditorPluginFactory =
  (monacoEditorPlugin as unknown as { default?: typeof monacoEditorPlugin }).default ?? monacoEditorPlugin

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
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@element-plus/icons-vue/')) return 'element-icons'
          if (id.includes('/node_modules/element-plus/es/components/table/')) return 'element-table'
          if (id.includes('/node_modules/element-plus/')) return 'element-plus'
          if (
            id.includes('/node_modules/@vue/') ||
            id.includes('/node_modules/vue/') ||
            id.includes('/node_modules/vue-router/')
          ) return 'vue-vendor'
        },
      },
    },
  },
  plugins: [
    vue(),
    monacoEditorPluginFactory({})

  ],

})
