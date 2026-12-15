import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path';

export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd());

  return {
    server: {
      port: 9004,
      strictPort: true,
      fs: { allow: [__dirname, path.resolve(__dirname, '../shared')] },
      cors: { origin: /^https?:\/\/(localhost|127\.0\.0\.1):9000$/ },

      proxy:{
        '^/(?:aisystem-sub-api/)?aisystemApi':{
          target: env.VITE_API_URL || 'http://127.0.0.1:8051',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/(?:aisystem-sub-api\/)?aisystemApi/, '')
        }
      }
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src')
      },
    },
    plugins: [vue()],
  }
})
