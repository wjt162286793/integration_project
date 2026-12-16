import { sealCredentials } from '../../../shared/credentials'
import request from '@/utils/request'
const api_url = '/mainapi'

export interface ApiResponse<T = unknown> {
    code: number
    msg?: string
    data: T
}

export interface AuthUser {
    user_id: string
    account: string
    displayName: string
    token: string
    appRuleList: string[]
}

const api = {
    test:'/',
    login:'/auth/login',
    register:'/auth/register',
    reqUserInfo:'/auth/userInfo',
}

export const testApi = ()=>{
    return request({
        url:'/api/',
        params:null,
        method:'GET'
    })
}
export const loginApi = async (data: { account: string; password: string; appName?: string }): Promise<ApiResponse<AuthUser>> => {
    return request({
        url:`${api_url}${api.login}`,
        method:'POST',
        data: await sealCredentials(api_url, '/auth/login', data)
    }) as unknown as Promise<ApiResponse<AuthUser>>
}

export const registerApi = async (data: { account: string; password: string; displayName?: string }): Promise<ApiResponse<AuthUser>> => {
    return request({
        url:`${api_url}${api.register}`,
        method:'POST',
        data: await sealCredentials(api_url, '/auth/register', data)
    }) as unknown as Promise<ApiResponse<AuthUser>>
}

export const reqUserInfoApi = (): Promise<ApiResponse<AuthUser>> => {
    return request({
        url:`${api_url}${api.reqUserInfo}`,
        method:'GET'
    }) as unknown as Promise<ApiResponse<AuthUser>>
}

export const initializeDefaultAssetsApi = (): Promise<ApiResponse<{ copied: Record<string, number> }>> => {
    return request({
        url: `${api_url}/bigdata/assets/initialize-defaults`,
        method: 'POST',
    }) as unknown as Promise<ApiResponse<{ copied: Record<string, number> }>>
}

export const logoutApi = (): Promise<ApiResponse> => {
    return request({
        url: `${api_url}/auth/logout`,
        method: 'POST',
    }) as unknown as Promise<ApiResponse>
}
