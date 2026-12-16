import { apiBase } from '../../../shared/api-runtime'
import { sealCredentials } from '../../../shared/credentials'
import request from '@/utils/request'


const login = '/auth/login'
const register = '/auth/register'
const userInfo = '/auth/userInfo'
const fileList = '/bigdata/fileList'
const savehashTofile = '/bigdata/savehashTofile'
const deleteFile = '/bigdata/deleteFile'
const bigdata = '/bigdata'

export const loginApi = async (data: { account: string; password: string }) => {
    return request<UserInfo>({
        url: login,
        method: 'post',
        data: await sealCredentials(apiBase('bigdata'), '/auth/login', { ...data, appName: 'bigdata' })
    })
}

export const registerApi = async (data: { account: string; password: string; displayName?: string }) => {
    return request<UserInfo>({
        url: register,
        method: 'post',
        data: await sealCredentials(apiBase('bigdata'), '/auth/register', data)
    })
}

export const getUserInfoApi = () => {
    return request<UserInfo>({
        url: userInfo,
        method: 'get'
    })
}

export const initializeDefaultAssetsApi = () =>
    request({ url: `${bigdata}/assets/initialize-defaults`, method: 'post' })

export const logoutApi = () => request({ url: '/auth/logout', method: 'post' })

export const fileListApi = () => {
    return request<FileRecord[]>({
        url: fileList,
        method: 'get',
    })
}

export const savehashTofileApi = (data: Record<string, unknown>) => {
    return request({
        url: savehashTofile,
        method: 'post',
        data,
        timeout: 120000
    })
}

export const deleteFileApi = (data: Record<string, unknown>) => {
    return request({
        url: deleteFile,
        method: 'post',
        data
    })
}

export const importAssetsApi = (data: Record<string, unknown>[]) =>
    request<{ processed: number }>({ url: '/bigdata/assets/import', method: 'post', data, timeout: 60000 })

export const assetListApi = (params?: Record<string, unknown>) => request<AssetRecord[]>({ url: `${bigdata}/assets`, method: 'get', params })
export const createAssetApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/assets`, method: 'post', data })
export const updateAssetApi = (id: string, data: Record<string, unknown>) => request({ url: `${bigdata}/assets/${encodeURIComponent(id)}`, method: 'put', data })
export const removeAssetApi = (id: string) => request({ url: `${bigdata}/assets/${encodeURIComponent(id)}`, method: 'delete' })

export const todoListApi = () => request<Todo[]>({ url: `${bigdata}/workbench/todoList`, method: 'get' })
export const createTodoApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/createTodo`, method: 'post', data })
export const updateTodoApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/updateTodo`, method: 'post', data })
export const finishTodoApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/finishTodo`, method: 'post', data })
export const deleteTodoApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/deleteTodo`, method: 'post', data })
export const systemMessageListApi = () => request<SystemMessage[]>({ url: `${bigdata}/workbench/systemMessageList`, method: 'get' })
export const createSystemMessageApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/createSystemMessage`, method: 'post', data })
export const readSystemMessageApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/readSystemMessage`, method: 'post', data })
export const deleteSystemMessageApi = (data: Record<string, unknown>) => request({ url: `${bigdata}/workbench/deleteSystemMessage`, method: 'post', data })

export const modelListApi = (kind: string) => request<Model[]>({ url: `${bigdata}/modeBuild/${kind}/list`, method: 'get' })
export const modelDetailApi = (kind: string, id: string) => request<ModelDetail>({ url: `${bigdata}/modeBuild/${kind}/detail`, method: 'get', params: { id } })
export const createModelApi = (kind: string, data: Record<string, unknown>) => request<Model>({ url: `${bigdata}/modeBuild/${kind}/create`, method: 'post', data })
export const updateModelMetaApi = (kind: string, data: Record<string, unknown>) => request({ url: `${bigdata}/modeBuild/${kind}/updateMeta`, method: 'post', data })
export const saveModelApi = (kind: string, data: { id: string; revision: number; graph_json: object }) => request<{ revision: number }>({ url: `${bigdata}/modeBuild/${kind}/save`, method: 'post', data })
export const deleteModelApi = (kind: string, data: Record<string, unknown>) => request({ url: `${bigdata}/modeBuild/${kind}/delete`, method: 'post', data })
export const favoriteModelApi = (kind: string, data: { id: string; favorite: boolean }) => request({ url: `${bigdata}/modeBuild/${kind}/favorite`, method: 'post', data })
export const copyModelToTargetApi = (data: { source_kind: string; source_id: string; target_kind: string; target_id: string; target_revision: number }) => request<{ copied_cells: number }>({ url: `${bigdata}/modeBuild/copy`, method: 'post', data })
export const clearModelInstancesApi = () => request<{total:number}>({ url: `${bigdata}/modeBuild/clear`, method: 'post' })

export const chartOverviewApi = () => request<Overview>({ url: `${bigdata}/chart/overview`, method: 'get' })
export const qualityListApi = () => request<QualityItem[]>({ url: `${bigdata}/quality/list`, method: 'get' })
export const runQualityChecksApi = () => request<{checked:number}>({ url: `${bigdata}/quality/check`, method: 'post' })
export const alertListApi = () => request<AlertItem[]>({ url: `${bigdata}/alerts/list`, method: 'get' })
export const checkAlertRulesApi = () => request<{message:string}>({ url: `${bigdata}/alerts/check`, method: 'post' })
export const updateAlertStatusApi = (id: string, status: string) => request<AlertItem>({ url: `${bigdata}/alerts/${encodeURIComponent(id)}/status`, method: 'post', data: { status } })

interface UserInfo {
  user_id: string
  account: string
  displayName: string
  token: string
  appRuleList: string[]
}
export type AlertItem = { id: string; title: string; detail: string; level: string; source: string; time: string; status: string }
export type AssetRecord = { id: string; name: string; price: number; source: string; tags: string[]; status: string; type: string; category: string; level: number; liable_name: string; create_time: string; update_time: string; description: string; demo?: boolean }
export type QualityItem = { key: string; name: string; source: string; rule: string; score: number; issues: number; status: string; owner: string; checked: string }

export type FileRecord = { hash: string; tus_id: string; name: string; size: number; extension: string; time: string }
type Todo = { id: string; title: string; detail: string; status: string; level: number; update_at: string }
type SystemMessage = { id: string; title: string; create_at: string; content: string; msg_status: number }
type Model = { id: string; kind: string; name: string; cname: string; is_mine: boolean; is_favorite: boolean; update_at: string }
type ModelDetail = Model & { graph_json: { cells: import('@antv/x6').Cell.Properties[] }; revision: number }
type Distribution = { key: string; value: number }
export interface Overview {
  dailyUserValues: number[]
  applicationDomainDistribution: Distribution[]
  mainRegions: Distribution[]
  moduleUsageDistribution: Distribution[]
  mainAssetGrowth: { key: string; values: number[] }[]
  map: { points: object[]; lines: object[] }
}
