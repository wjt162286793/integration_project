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
      proxy:{
        '/bigdata-sub-api/fileMode':{
          target: 'http://127.0.0.1:8051',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/bigdata-sub-api/, '')
        },
        '^/fileMode(?:/.*)?$':{
          target: 'http://127.0.0.1:8051',
          changeOrigin: true
        },
        '/bigdataApi':{
          target: env.VITE_API_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/bigdataApi/, '')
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
