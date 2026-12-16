import { sealCredentials } from '../../../shared/credentials'
import axios from 'axios'
import { getUiPreferences } from '../../../shared/ui-runtime'

export interface DevopsUser {
  user_id: string
  account: string
  displayName: string
  token: string
  appRuleList: string[]
}

export interface AuthResponse {
  code: number
  msg?: string
  data: DevopsUser
}

const baseURL = window.$wujie?.props ? '/mainapi' : '/api'
const request = axios.create({
  baseURL,
  timeout: 8000,
})

request.interceptors.request.use((config) => {
  config.headers.set('Accept-Language', getUiPreferences().locale)
  return config
})

export const loginDevopsApi = async (account: string, password: string): Promise<AuthResponse> => {
  const response = await request.post<AuthResponse>('/devops/login', await sealCredentials(baseURL, '/devops/login', { account, password }))
  return response.data
}

export const getDevopsUserInfoApi = async (token: string): Promise<AuthResponse> => {
  const response = await request.get<AuthResponse>('/devops/userInfo', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}
