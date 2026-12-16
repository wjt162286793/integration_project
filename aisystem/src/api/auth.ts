import { apiBase } from '../../../shared/api-runtime'
import { sealCredentials } from '../../../shared/credentials'
import request from '@/utils/request'

export interface AuthUser {
  user_id: string
  account: string
  displayName: string
  token: string
  appRuleList: string[]
}

export interface AuthResponse {
  code: number
  msg?: string
  data: AuthUser
}

export const loginApi = async (data: { account: string; password: string }): Promise<AuthResponse> =>
  request({
    url: '/auth/login',
    method: 'post',
    data: await sealCredentials(apiBase('aisystem'), '/auth/login', { ...data, appName: 'aisystem' }),
  }) as unknown as Promise<AuthResponse>

export const registerApi = async (data: {
  account: string
  password: string
  displayName?: string
}): Promise<AuthResponse> =>
  request({
    url: '/auth/register',
    method: 'post',
    data: await sealCredentials(apiBase('aisystem'), '/auth/register', data),
  }) as unknown as Promise<AuthResponse>

export const initializeDefaultAssetsApi = () =>
  request({
    url: '/bigdata/assets/initialize-defaults',
    method: 'post',
  }) as unknown as Promise<{ code: number; msg?: string }>

export const getUserInfoApi = (): Promise<AuthResponse> =>
  request({
    url: '/auth/userInfo',
    method: 'get',
  }) as unknown as Promise<AuthResponse>
