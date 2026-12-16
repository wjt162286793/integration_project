import axios from 'axios'
import { ElMessage } from 'element-plus';
import router from '@/router';
import { getAuthToken, clearAuthToken } from '../../../shared/auth-runtime'
import { getUiPreferences } from '../../../shared/ui-runtime'

const request = axios.create({
    // baseURL:'/api',
    timeout:6000
})

request.interceptors.request.use((config)=>{
    config.headers.set('Accept-Language', getUiPreferences().locale)
    const publicAuthRequest = /\/auth\/(login|register)$/.test(config.url ?? '')
    if (!publicAuthRequest) {
        const token = getAuthToken();
        if (token) {
            config.headers.authorization = `Bearer ${token}`;
        } else {
            ElMessage.warning('未登录，请先登录');
            router.push('/login');
            return Promise.reject(new Error('未登录'));
        }
    }
    return config;
})

request.interceptors.response.use((config)=>{
   if(config.data.code === 200){
    return config.data
   } else if ([7001, 7002].includes(config.data.code)) {
    if (config.config.headers.authorization === 'Bearer ' + getAuthToken()) {
      ElMessage.warning('登录已失效，请重新登录')
      clearAuthToken()
    }
    return Promise.reject(new Error('未登录'))
   }else{
    // 其它业务码（如登录失败 7003）：原实现此处无返回值，导致调用方 res.code 恒为 undefined
    return config.data
   }
},(error)=>{
   // 网络错误 / 超时 / 5xx：统一提示并向下抛出，避免静默失败
   ElMessage.error(error?.message || '网络异常，请稍后重试');
   return Promise.reject(error);
})

export default request
