import axios, { type AxiosRequestConfig } from 'axios'
import { getAuthToken } from '../../../shared/auth-runtime'
import { getUiPreferences } from '../../../shared/ui-runtime'

/** 统一响应结构：{ code, msg, data } */
interface ApiEnvelope<T> {
  code: number
  msg?: string
  data: T
}

const client = axios.create({
  baseURL: window.$wujie?.props ? '/mainapi' : '/api',
  timeout: 10000,
})

client.interceptors.request.use((config) => {
  config.headers.set('Accept-Language', getUiPreferences().locale)
  const token = getAuthToken()
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/** 发起请求并解包 data；业务码非 200 时抛出错误。 */
async function unwrap<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await client.request<ApiEnvelope<T>>(config)
  const body = response.data
  if (!body || body.code !== 200) {
    throw new Error(body?.msg || '请求失败')
  }
  return body.data
}

export const logoutDevopsApi = () => unwrap<null>({ url: '/auth/logout', method: 'post' })

// ------------------------------------------------------------------ 类型
export type AppType = 'python' | 'node' | 'java' | 'php' | 'html'

export interface SystemItem {
  id: string
  name: string
  key: string
  departmentId?: string
  department?: string
  members: string[]
  applicationIds: string[]
  applications: number
  owner: string
  status: string
  description?: string
  favorite: boolean
  createdBy?: string
  createdAt?: string
  updatedAt?: string
  orchestration?: { mode: string; description: string }
}

export interface EnvItem { name: string; status: string; url: string }
export interface PackageItem { name: string; version: string; size: string; uploadedAt: string }
export interface QualityGate { coverage: number; duplicated: number; blockers: number; passed: boolean }

export interface ApplicationItem {
  id: string
  name: string
  systemId?: string
  system: string
  type: AppType
  typeLabel: string
  repository: string
  branch: string
  owner: string
  members: string[]
  status: string
  description?: string
  createdAt?: string
  updatedAt?: string
  environments: EnvItem[]
  packages: PackageItem[]
  qualityGate: QualityGate
  formValues?: Record<string, unknown>
}

export interface BranchItem { name: string; lastCommit: string; author: string; updatedAt: string }
export interface FileItem { name: string; type: string; size: string }
export interface RepositoryItem {
  id: string
  name: string
  path: string
  applicationId: string
  application: string
  defaultBranch: string
  visibility: string
  updatedAt: string
  branches: BranchItem[]
  files: FileItem[]
}

export interface PortItem { port: number; application: string; protocol: string; status: string }
export interface MachineItem {
  id: string
  name: string
  ip: string
  os: string
  cpu: string
  memory: string
  disk: string
  room: string
  status: string
  owner: string
  tags: string[]
  ports: PortItem[]
}
export interface MachinePortRow extends PortItem { machine: string; ip: string }

export interface PipelineRunStage { name: string; status: string; duration: string; logs: string[] }
export interface PipelineRun {
  id: string
  pipelineId: string
  pipeline: string
  status: string
  trigger: string
  duration: string
  startedAt: string
  finishedAt: string
  stages: PipelineRunStage[]
}
export interface PipelineItem {
  id: string
  name: string
  applicationId: string
  application: string
  type: AppType
  environment: string
  branch: string
  status: string
  updatedAt?: string
  params: Record<string, unknown>
  formValues?: Record<string, unknown>
  lastRun: { id: string; status: string; duration: string; startedAt: string } | null
}
export interface PipelineDetail extends PipelineItem { runs: PipelineRun[] }

export interface CardItem {
  id: string
  title: string
  requirementId: string
  priority: string
  status: string
  creator: string
  assignee: string
  startDate: string
  dueDate: string
  description: string
  tags: string[]
  attachments: string[]
}
export interface IterationItem {
  id: string
  name: string
  cycle: string
  department: string
  owner: string
  startDate: string
  endDate: string
  status: string
  cards: CardItem[]
}

export interface TestPlan { id: string; name: string; iteration: string; application: string; owner: string; caseCount: number; passRate: number; status: string }
export interface TestCase { id: string; planId: string; title: string; precondition: string; steps: string; expected: string; priority: string; executor: string; status: string }

export interface OrchestrationNode { id: string; name: string; type: string; dependsOn: string[]; status: string }
export interface OrchestrationItem {
  id: string
  name: string
  description: string
  mode: string
  status: string
  system: string
  updatedAt: string
  nodes: OrchestrationNode[]
  lastRun: { id: string; status: string; startedAt: string }
}

export interface TaskItem {
  id: string
  name: string
  cron: string
  cronText: string
  action: string
  target: string
  status: string
  owner: string
  lastRunAt: string
  nextRunAt: string
}

export interface LogFileItem {
  id: string
  name: string
  source: string
  application: string
  environment: string
  level: string
  size: string
  createdAt: string
}

export interface RoleMatrixRow { role: string; roleKey: string; modules: Record<string, string> }
export interface PermissionUser { id: string; name: string; account: string; department: string; role: string; roleKey: string }

export interface ConfigItem { id: string; name: string; scope: string; templateKey: string; version: number; status: string; owner: string; updatedAt?: string }

export interface DepartmentNode {
  id: string
  name: string
  parentId: string | null
  leader: string
  memberCount: number
  type: string
  children?: DepartmentNode[]
}
export interface MemberItem { id: string; name: string; departmentId: string; role: string; roleKey: string; systems: string[]; iteration: string; account: string }

export interface FormField {
  key: string
  label: string
  type: string
  span?: number
  required?: boolean
  default?: unknown
  placeholder?: string
  help?: string
  collapsible?: boolean
  language?: string
  dataSource?: { kind: 'static' | 'api'; options?: string[]; url?: string; labelField?: string; valueField?: string }
  validators?: { type: string; value?: string; min?: number; max?: number; message?: string }[]
  children?: FormField[]
}

export interface FormTemplateMeta {
  revision?: number
  key: string
  name: string
  scope: string
  type?: string
  version: number
  status: string
  layout?: { columns: number; labelWidth: number }
  updatedAt?: string
}
export interface FormTemplate {
  meta: FormTemplateMeta
  schema: FormField[]
  rules: { when: string; then: Record<string, unknown> }[]
  versions?: { version: number; publishedAt: string }[]
}

export interface OverviewData {
  metrics: { label: string; value: number; unit: string; caption: string }[]
  systems: SystemItem[]
  recentPipelines: PipelineItem[]
  machines: { total: number; healthy: number }
}

// ------------------------------------------------------------------ 概览
export const getOverviewApi = () => unwrap<OverviewData>({ url: '/devops/overview', method: 'get' })

// ------------------------------------------------------------------ 系统管理
export const listSystemsApi = (params?: { scope?: string; keyword?: string }) =>
  unwrap<{ total: number; items: SystemItem[] }>({ url: '/devops/systems', method: 'get', params })
export const getSystemApi = (id: string) =>
  unwrap<SystemItem & { applicationList: ApplicationItem[] }>({ url: `/devops/systems/${id}`, method: 'get' })
export const createSystemApi = (payload: Partial<SystemItem>) =>
  unwrap<SystemItem>({ url: '/devops/systems', method: 'post', data: payload })
export const updateSystemApi = (id: string, payload: Partial<SystemItem>) =>
  unwrap<SystemItem>({ url: `/devops/systems/${id}`, method: 'put', data: payload })
export const deleteSystemApi = (id: string) => unwrap<null>({ url: `/devops/systems/${id}`, method: 'delete' })
export const updateSystemOrchestrationApi = (id: string, payload: { mode: string; description: string }) =>
  unwrap<SystemItem>({ url: `/devops/systems/${id}/orchestration`, method: 'put', data: payload })

// ------------------------------------------------------------------ 应用管理
export const listApplicationsApi = (params?: { keyword?: string; type?: string }) =>
  unwrap<{ total: number; items: ApplicationItem[]; typeStats: Record<string, number> }>({ url: '/devops/applications', method: 'get', params })
export const getApplicationApi = (id: string) =>
  unwrap<ApplicationItem>({ url: `/devops/applications/${id}`, method: 'get' })
export const createApplicationApi = (payload: Partial<ApplicationItem> & { formValues?: Record<string, unknown> }) =>
  unwrap<ApplicationItem>({ url: '/devops/applications', method: 'post', data: payload })
export const updateApplicationApi = (id: string, payload: Partial<ApplicationItem>) =>
  unwrap<ApplicationItem>({ url: `/devops/applications/${id}`, method: 'put', data: payload })
export const deleteApplicationApi = (id: string) => unwrap<null>({ url: `/devops/applications/${id}`, method: 'delete' })

// ------------------------------------------------------------------ 仓库管理
export const listRepositoriesApi = (params?: { keyword?: string }) =>
  unwrap<{ total: number; items: RepositoryItem[] }>({ url: '/devops/repositories', method: 'get', params })
export const getRepositoryApi = (id: string) =>
  unwrap<RepositoryItem>({ url: `/devops/repositories/${id}`, method: 'get' })

// ------------------------------------------------------------------ 机器管理
export const listMachinesApi = (params?: { keyword?: string }) =>
  unwrap<{ total: number; items: MachineItem[]; ports: MachinePortRow[] }>({ url: '/devops/machines', method: 'get', params })
export const createMachineApi = (payload: Partial<MachineItem>) =>
  unwrap<MachineItem>({ url: '/devops/machines', method: 'post', data: payload })
export const createMachinePortApi = (machineId: string, payload: { port: number; application?: string; protocol?: string }) =>
  unwrap<MachineItem>({ url: `/devops/machines/${machineId}/ports`, method: 'post', data: payload })

// ------------------------------------------------------------------ 流水线管理
export const listPipelinesApi = (params?: { keyword?: string; application?: string }) =>
  unwrap<{ total: number; items: PipelineItem[] }>({ url: '/devops/pipelines', method: 'get', params })
export const getPipelineApi = (id: string) =>
  unwrap<PipelineDetail>({ url: `/devops/pipelines/${id}`, method: 'get' })
export const createPipelineApi = (payload: Partial<PipelineItem> & { formValues?: Record<string, unknown> }) =>
  unwrap<PipelineItem>({ url: '/devops/pipelines', method: 'post', data: payload })
export const updatePipelineApi = (id: string, payload: Partial<PipelineItem>) =>
  unwrap<PipelineItem>({ url: `/devops/pipelines/${id}`, method: 'put', data: payload })
export const deletePipelineApi = (id: string) => unwrap<null>({ url: `/devops/pipelines/${id}`, method: 'delete' })
export const runPipelineApi = (id: string) =>
  unwrap<PipelineRun>({ url: `/devops/pipelines/${id}/run`, method: 'post' })
export const getPipelineRunApi = (runId: string) =>
  unwrap<PipelineRun>({ url: `/devops/pipelines/runs/${runId}`, method: 'get' })

// ------------------------------------------------------------------ 迭代管理
export const listIterationsApi = () =>
  unwrap<{ total: number; items: IterationItem[] }>({ url: '/devops/iterations', method: 'get' })
export const getIterationApi = (id: string) =>
  unwrap<IterationItem>({ url: `/devops/iterations/${id}`, method: 'get' })
export const createIterationApi = (payload: Partial<IterationItem>) =>
  unwrap<IterationItem>({ url: '/devops/iterations', method: 'post', data: payload })
export const createIterationCardApi = (iterationId: string, payload: Partial<CardItem> & { prefix?: string }) =>
  unwrap<CardItem>({ url: `/devops/iterations/${iterationId}/cards`, method: 'post', data: payload })
export const updateIterationCardApi = (iterationId: string, cardId: string, payload: Partial<CardItem>) =>
  unwrap<CardItem>({ url: `/devops/iterations/${iterationId}/cards/${cardId}`, method: 'patch', data: payload })

// ------------------------------------------------------------------ 测试管理
export const listTestPlansApi = () =>
  unwrap<{ total: number; items: TestPlan[] }>({ url: '/devops/testing/plans', method: 'get' })
export const listTestCasesApi = (planId?: string) =>
  unwrap<{ total: number; items: TestCase[] }>({ url: '/devops/testing/cases', method: 'get', params: { planId } })
export const createTestCaseApi = (payload: Partial<TestCase>) =>
  unwrap<TestCase>({ url: '/devops/testing/cases', method: 'post', data: payload })
export const updateTestCaseApi = (id: string, payload: Partial<TestCase>) =>
  unwrap<TestCase>({ url: `/devops/testing/cases/${id}`, method: 'patch', data: payload })

// ------------------------------------------------------------------ 编排管理
export const listOrchestrationsApi = () =>
  unwrap<{ total: number; items: OrchestrationItem[] }>({ url: '/devops/orchestrations', method: 'get' })
export const getOrchestrationApi = (id: string) =>
  unwrap<OrchestrationItem>({ url: `/devops/orchestrations/${id}`, method: 'get' })
export const runOrchestrationApi = (id: string) =>
  unwrap<OrchestrationItem>({ url: `/devops/orchestrations/${id}/run`, method: 'post' })

// ------------------------------------------------------------------ 任务管理
export const listTasksApi = () =>
  unwrap<{ total: number; items: TaskItem[] }>({ url: '/devops/tasks', method: 'get' })
export const createTaskApi = (payload: Partial<TaskItem>) =>
  unwrap<TaskItem>({ url: '/devops/tasks', method: 'post', data: payload })
export const updateTaskApi = (id: string, payload: Partial<TaskItem>) =>
  unwrap<TaskItem>({ url: `/devops/tasks/${id}`, method: 'patch', data: payload })
export const deleteTaskApi = (id: string) => unwrap<null>({ url: `/devops/tasks/${id}`, method: 'delete' })

// ------------------------------------------------------------------ 日志管理
export const listLogsApi = (params?: { source?: string; application?: string; environment?: string; level?: string; keyword?: string }) =>
  unwrap<{ total: number; items: LogFileItem[] }>({ url: '/devops/logs', method: 'get', params })
export const getLogApi = (id: string) =>
  unwrap<LogFileItem & { lines: string[] }>({ url: `/devops/logs/${id}`, method: 'get' })

// ------------------------------------------------------------------ 权限管理
export const getPermissionMatrixApi = () =>
  unwrap<{ roles: RoleMatrixRow[] }>({ url: '/devops/permissions/matrix', method: 'get' })
export const listPermissionUsersApi = () =>
  unwrap<{ total: number; items: PermissionUser[] }>({ url: '/devops/permissions/users', method: 'get' })
export const updatePermissionUserApi = (id: string, payload: Partial<PermissionUser>) =>
  unwrap<PermissionUser>({ url: `/devops/permissions/users/${id}`, method: 'put', data: payload })

// ------------------------------------------------------------------ 配置管理
export const listConfigsApi = (params?: { keyword?: string }) =>
  unwrap<{ total: number; items: ConfigItem[] }>({ url: '/devops/settings/configs', method: 'get', params })
export const createConfigApi = (payload: Partial<ConfigItem>) =>
  unwrap<ConfigItem>({ url: '/devops/settings/configs', method: 'post', data: payload })
export const updateConfigApi = (id: string, payload: Partial<ConfigItem>) =>
  unwrap<ConfigItem>({ url: `/devops/settings/configs/${id}`, method: 'put', data: payload })
export const deleteConfigApi = (id: string) => unwrap<null>({ url: `/devops/settings/configs/${id}`, method: 'delete' })

// ------------------------------------------------------------------ 部门管理
export const getDepartmentTreeApi = () =>
  unwrap<DepartmentNode[]>({ url: '/devops/departments/tree', method: 'get' })
export const getDepartmentMembersApi = (id: string) =>
  unwrap<MemberItem[]>({ url: `/devops/departments/${id}/members`, method: 'get' })

// ------------------------------------------------------------------ 表单配置器
export const listFormTemplatesApi = (scope?: string) =>
  unwrap<{ total: number; items: FormTemplateMeta[] }>({ url: '/devops/form-templates', method: 'get', params: { scope } })
export const getFormTemplateApi = (key: string, version?: number) =>
  unwrap<FormTemplate>({ url: `/devops/form-templates/${key}`, method: 'get', params: version ? { version } : undefined })
export const saveFormTemplateDraftApi = (key: string, payload: { revision: number; schema?: FormField[]; rules?: FormTemplate['rules']; meta?: Partial<FormTemplateMeta>; name?: string; scope?: string; type?: string }) =>
  unwrap<FormTemplate>({ url: `/devops/form-templates/${key}/draft`, method: 'put', data: payload })
export const publishFormTemplateApi = (key: string, revision: number) =>
  unwrap<FormTemplateMeta>({ url: `/devops/form-templates/${key}/publish`, method: 'post', params: { revision } })
export const rollbackFormTemplateApi = (key: string, version: number) =>
  unwrap<FormTemplateMeta>({ url: `/devops/form-templates/${key}/rollback`, method: 'post', data: { version } })
export const createFormInstanceApi = (payload: { templateKey: string; version: number; values: Record<string, unknown> }) =>
  unwrap<unknown>({ url: '/devops/form-instances', method: 'post', data: payload })

/** 下载日志内容（走受鉴权的接口，用 blob 触发浏览器下载）。 */
export async function downloadLogApi(id: string, filename: string): Promise<void> {
  const response = await client.get(`/devops/logs/${id}/download`, { responseType: 'blob' })
  const url = URL.createObjectURL(response.data as Blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
