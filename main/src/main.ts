import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import WujieVue from 'wujie-vue3'
import 'element-plus/es/components/message/style/css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import {createPinia} from 'pinia'
import './style.css'
import '../../shared/controls.css'
import { initializeUiRuntime } from './ui-preferences'


const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(WujieVue)
initializeUiRuntime()
//应用无界
app.mount('#app')
