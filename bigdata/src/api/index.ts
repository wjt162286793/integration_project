import request from '@/utils/request'


const login = '/auth/login'
const register = '/auth/register'
const userInfo = '/auth/userInfo'
const fileList = '/bigdata/fileList'
const savehashTofile = '/bigdata/savehashTofile'
const deleteFile = '/bigdata/deleteFile'

export const loginApi = (data: { account: string; password: string }) => {
    return request({
        url: login,
        method: 'post',
        data: { ...data, appName: 'bigdata' }
    })
}

export const registerApi = (data: { account: string; password: string; displayName?: string }) => {
    return request({
        url: register,
        method: 'post',
        data
    })
}

export const getUserInfoApi = () => {
    return request({
        url: userInfo,
        method: 'get'
    })
}

export const fileListApi = (data: any) => {
    return request({
        url: fileList,
        method: 'get',
        data
    })
}

export const savehashTofileApi = (data: any) => {
    return request({
        url: savehashTofile,
        method: 'post',
        data,
        timeout: 120000
    })
}

export const deleteFileApi = (data: any) => {
    return request({
        url: deleteFile,
        method: 'post',
        data
    })
}
