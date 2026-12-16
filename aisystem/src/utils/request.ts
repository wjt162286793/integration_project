import axios from 'axios'
import { clearAuthToken, getAuthToken } from '../../../shared/auth-runtime'

import { apiBase } from '../../../shared/api-runtime'
import { getUiPreferences } from '../../../shared/ui-runtime'

const baseURL = apiBase('aisystem')

const request = axios.create({
  baseURL,
  timeout: 6000,
})

// 添加请求拦截器(参考exchange的token处理)
request.interceptors.request.use((config)=>{
  config.headers.set('Accept-Language', getUiPreferences().locale)
  const publicAuthRequest = /\/auth\/(login|register)$/.test(config.url ?? '')
  if (!publicAuthRequest) {
    const token = getAuthToken()
    if (!token) return Promise.reject(new Error('未登录'))
    config.headers.authorization = `Bearer ${token}`
  }
  return config;
})

request.interceptors.response.use((response)=>{
   if (typeof response.data?.code !== 'number') throw new Error('接口响应格式错误，请检查 API 代理')
    if ([7001, 7002].includes(response.data.code) && response.config.headers.authorization === 'Bearer ' + getAuthToken()) {
      clearAuthToken()
    }
   return response.data
})

export default request
