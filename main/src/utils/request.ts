import axios from 'axios'
import { ElMessage } from 'element-plus';
import router from '@/router';
import { getAuthToken, clearAuthToken } from '../../../shared/auth-runtime'

const request = axios.create({
    // baseURL:'/api',
    timeout:6000
})

request.interceptors.request.use((config)=>{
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
   }else if(config.data.code === 7001){
    ElMessage.warning('未登录，请先登录');
    clearAuthToken()
    router.push('/login');
    return Promise.reject(new Error('未登录'));
   }else if(config.data.code === 7002){
    ElMessage.warning('token过期');
    clearAuthToken()
    router.push('/login');
    return Promise.reject(new Error('未登录'));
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
