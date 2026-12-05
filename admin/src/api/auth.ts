import axios from 'axios'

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

const request = axios.create({
  baseURL: window.$wujie?.props ? '/mainapi' : '/api',
  timeout: 8000,
})

export const loginDevopsApi = async (account: string, password: string): Promise<AuthResponse> => {
  const response = await request.post<AuthResponse>('/devops/login', { account, password })
  return response.data
}

export const getDevopsUserInfoApi = async (token: string): Promise<AuthResponse> => {
  const response = await request.get<AuthResponse>('/devops/userInfo', {
    headers: { Authorization: `Bearer ${token}` },
  })
  return response.data
}
