import axios, { type AxiosRequestConfig } from 'axios'
import { clearAuthToken, getAuthToken } from '../../../shared/auth-runtime'
import { apiBase } from '../../../shared/api-runtime'
import { getUiPreferences } from '../../../shared/ui-runtime'

const baseURL = apiBase('bigdata')

const request = axios.create({
    baseURL: baseURL,
    timeout:6000
})

request.interceptors.request.use((config)=>{
    config.headers.set('Accept-Language', getUiPreferences().locale)
    const publicAuthRequest = /\/auth\/(login|register)$/.test(config.url ?? '')
    const token = publicAuthRequest ? null : getAuthToken()
    if (token) {
        config.headers.authorization = `Bearer ${token}`
    }
    return config
})

request.interceptors.response.use((response)=>{
   if (typeof response.data?.code !== 'number') throw new Error('接口响应格式错误，请检查 API 代理')
    if ([7001, 7002].includes(response.data.code) && response.config.headers.authorization === 'Bearer ' + getAuthToken()) {
      clearAuthToken()
    }
    return response.data
})

export interface ApiResult<T> {
  code: number
  msg?: string
  data: T
  id?: string
  price?: number
}

// The response interceptor unwraps AxiosResponse before resolving.
export default function send<T = unknown>(config: AxiosRequestConfig) {
  return request.request<unknown, ApiResult<T>>(config)
}
