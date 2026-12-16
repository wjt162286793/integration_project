import { createApp } from 'vue'
import './style.css'
import './styles/devops.css'
import 'element-plus/es/components/message/style/css'
import { ElLoading } from 'element-plus'
import 'element-plus/es/components/loading/style/css'
import 'element-plus/es/components/message-box/style/css'
import App from './App.vue'
import router from './router'
import '../../shared/controls.css'
import { initializeUiRuntime } from '../../shared/ui-runtime'

initializeUiRuntime()

const app = createApp(App)

app.use(ElLoading)
app.use(router)
app.mount('#app')
