import { defineConfig , loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path';


export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd());

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src')
      },
    },
    server:{// 开发环境服务器配置
      port: 9003,
      strictPort: true,
      fs: { allow: [__dirname, path.resolve(__dirname, '../shared')] },
      cors: { origin: /^https?:\/\/(localhost|127\.0\.0\.1):9000$/ },

      proxy:{
        '/bigdata-sub-api/fileMode':{
          target: env.VITE_API_URL || 'http://127.0.0.1:8051',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/bigdata-sub-api/, '')
        },
        '^/fileMode(?:/.*)?$':{
          target: env.VITE_API_URL || 'http://127.0.0.1:8051',
          changeOrigin: true
        },
        '^/(?:bigdata-sub-api/)?bigdataApi':{
          target: env.VITE_API_URL || 'http://127.0.0.1:8051',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/(?:bigdata-sub-api\/)?bigdataApi/, '')
        }
      }
    },
    // 添加生产环境构建配置
    build: {
      // 确保环境变量被正确注入
      rollupOptions: {
        // 其他配置...
      }
    }
  }
})
