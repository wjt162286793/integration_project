import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import 'element-plus/es/components/message/style/css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '../../shared/controls.css'
import { initializeUiRuntime } from '../../shared/ui-runtime'

initializeUiRuntime()
const app =  createApp(App)

app.mount('#app')
