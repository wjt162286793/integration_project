import { createApp } from 'vue'
import './style.css'
import './styles/devops.css'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIcons from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import { initializeUiRuntime } from '../../shared/ui-runtime'

initializeUiRuntime()

const app = createApp(App)

// 全局注册全部图标，页面可直接以 <el-icon><Grid /></el-icon> 使用
for (const [name, component] of Object.entries(ElementPlusIcons)) {
  app.component(name, component)
}

app.use(ElementPlus, { locale: zhCn })
app.use(router)
app.mount('#app')
