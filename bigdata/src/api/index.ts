import request from '@/utils/request'


const login = '/auth/login'
const register = '/auth/register'
const userInfo = '/auth/userInfo'
const fileList = '/bigdata/fileList'
const savehashTofile = '/bigdata/savehashTofile'
const deleteFile = '/bigdata/deleteFile'
const bigdata = '/bigdata'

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

export const initializeDefaultAssetsApi = () =>
    request({ url: `${bigdata}/assets/initialize-defaults`, method: 'post' })

export const logoutApi = () => request({ url: '/auth/logout', method: 'post' })

export const fileListApi = (_data?: any) => {
    return request({
        url: fileList,
        method: 'get',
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

export const assetListApi = (params?: any) => request({ url: `${bigdata}/assets`, method: 'get', params })
export const createAssetApi = (data: any) => request({ url: `${bigdata}/assets`, method: 'post', data })
export const updateAssetApi = (id: string, data: any) => request({ url: `${bigdata}/assets/${encodeURIComponent(id)}`, method: 'put', data })
export const removeAssetApi = (id: string) => request({ url: `${bigdata}/assets/${encodeURIComponent(id)}`, method: 'delete' })

export const todoListApi = () => request({ url: `${bigdata}/workbench/todoList`, method: 'get' })
export const createTodoApi = (data: any) => request({ url: `${bigdata}/workbench/createTodo`, method: 'post', data })
export const updateTodoApi = (data: any) => request({ url: `${bigdata}/workbench/updateTodo`, method: 'post', data })
export const finishTodoApi = (data: any) => request({ url: `${bigdata}/workbench/finishTodo`, method: 'post', data })
export const deleteTodoApi = (data: any) => request({ url: `${bigdata}/workbench/deleteTodo`, method: 'post', data })
export const systemMessageListApi = () => request({ url: `${bigdata}/workbench/systemMessageList`, method: 'get' })
export const createSystemMessageApi = (data: any) => request({ url: `${bigdata}/workbench/createSystemMessage`, method: 'post', data })
export const readSystemMessageApi = (data: any) => request({ url: `${bigdata}/workbench/readSystemMessage`, method: 'post', data })
export const deleteSystemMessageApi = (data: any) => request({ url: `${bigdata}/workbench/deleteSystemMessage`, method: 'post', data })

export const modelListApi = (kind: string) => request({ url: `${bigdata}/modeBuild/${kind}/list`, method: 'get' })
export const modelDetailApi = (kind: string, id: string) => request({ url: `${bigdata}/modeBuild/${kind}/detail`, method: 'get', params: { id } })
export const createModelApi = (kind: string, data: any) => request({ url: `${bigdata}/modeBuild/${kind}/create`, method: 'post', data })
export const updateModelMetaApi = (kind: string, data: any) => request({ url: `${bigdata}/modeBuild/${kind}/updateMeta`, method: 'post', data })
export const saveModelApi = (kind: string, data: any) => request({ url: `${bigdata}/modeBuild/${kind}/save`, method: 'post', data })
export const deleteModelApi = (kind: string, data: any) => request({ url: `${bigdata}/modeBuild/${kind}/delete`, method: 'post', data })
export const favoriteModelApi = (kind: string, data: { id: string; favorite: boolean }) => request({ url: `${bigdata}/modeBuild/${kind}/favorite`, method: 'post', data })
export const copyModelToTargetApi = (data: { source_kind: string; source_id: string; target_kind: string; target_id: string }) => request({ url: `${bigdata}/modeBuild/copy`, method: 'post', data })
export const clearModelInstancesApi = () => request({ url: `${bigdata}/modeBuild/clear`, method: 'post' })

export const chartOverviewApi = () => request({ url: `${bigdata}/chart/overview`, method: 'get' })
export const qualityListApi = () => request({ url: `${bigdata}/quality/list`, method: 'get' })
export const runQualityChecksApi = () => request({ url: `${bigdata}/quality/check`, method: 'post' })
export const alertListApi = () => request({ url: `${bigdata}/alerts/list`, method: 'get' })
export const checkAlertRulesApi = () => request({ url: `${bigdata}/alerts/check`, method: 'post' })
export const updateAlertStatusApi = (id: string, status: string) => request({ url: `${bigdata}/alerts/${encodeURIComponent(id)}/status`, method: 'post', data: { status } })
