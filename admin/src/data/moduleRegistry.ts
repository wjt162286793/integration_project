export interface ModuleColumn {
  key: string
  label: string
}

export interface ModuleRecord {
  [key: string]: string | number
}

export interface ModuleDefinition {
  key: string
  path: string
  title: string
  description: string
  group: string
  primaryLabel: string
  columns: ModuleColumn[]
  records: ModuleRecord[]
}

export const moduleGroups = [
  {
    title: '资源中心',
    items: [
      { key: 'systems', label: '系统管理', path: '/dashboard/systems', icon: 'Grid' },
      { key: 'applications', label: '应用管理', path: '/dashboard/applications', icon: 'Box' },
      { key: 'repositories', label: '仓库管理', path: '/dashboard/repositories', icon: 'Files' },
      { key: 'machines', label: '机器管理', path: '/dashboard/machines', icon: 'Monitor' },
    ],
  },
  {
    title: '研发交付',
    items: [
      { key: 'pipelines', label: '流水线管理', path: '/dashboard/pipelines', icon: 'Promotion' },
      { key: 'iterations', label: '迭代管理', path: '/dashboard/iterations', icon: 'Calendar' },
      { key: 'testing', label: '测试管理', path: '/dashboard/testing', icon: 'CircleCheck' },
      { key: 'orchestration', label: '编排管理', path: '/dashboard/orchestration', icon: 'SetUp' },
      { key: 'tasks', label: '任务管理', path: '/dashboard/tasks', icon: 'Timer' },
    ],
  },
  {
    title: '组织与治理',
    items: [
      { key: 'departments', label: '部门管理', path: '/dashboard/departments', icon: 'OfficeBuilding' },
      { key: 'logs', label: '日志管理', path: '/dashboard/logs', icon: 'Document' },
      { key: 'permissions', label: '权限管理', path: '/dashboard/permissions', icon: 'Lock' },
      { key: 'settings', label: '配置管理', path: '/dashboard/settings', icon: 'Operation' },
    ],
  },
]

export const moduleDefinitions: Record<string, ModuleDefinition> = {
  systems: {
    key: 'systems',
    path: 'systems',
    title: '系统管理',
    description: '以业务系统为边界，统一管理系统下的前端、后端及配套应用。',
    group: '资源中心',
    primaryLabel: '系统名称',
    columns: [
      { key: 'name', label: '系统名称' },
      { key: 'key', label: '系统标识' },
      { key: 'applications', label: '应用数量' },
      { key: 'owner', label: '负责人' },
      { key: 'status', label: '状态' },
      { key: 'updatedAt', label: '最近更新' },
    ],
    records: [
      { name: '集成工作台', key: 'integration-workspace', applications: 8, owner: '王建', status: '运行中', updatedAt: '2026-12-06 16:42' },
      { name: '数据分析平台', key: 'data-platform', applications: 5, owner: '陈琳', status: '运行中', updatedAt: '2026-12-05 11:20' },
      { name: '智能运营中心', key: 'ops-center', applications: 3, owner: '李明', status: '规划中', updatedAt: '2026-12-02 09:15' },
    ],
  },
  applications: {
    key: 'applications',
    path: 'applications',
    title: '应用管理',
    description: '登记应用基本信息、技术类型和代码归属，作为流水线与部署的管理入口。',
    group: '资源中心',
    primaryLabel: '应用名称',
    columns: [
      { key: 'name', label: '应用名称' },
      { key: 'system', label: '所属系统' },
      { key: 'type', label: '技术类型' },
      { key: 'repository', label: '代码仓库' },
      { key: 'owner', label: '负责人' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: 'workspace-web', system: '集成工作台', type: 'Vue / TypeScript', repository: 'integration/workspace-web', owner: '王建', status: '运行中' },
      { name: 'workspace-api', system: '集成工作台', type: 'Python / FastAPI', repository: 'integration/workspace-api', owner: '赵凯', status: '运行中' },
      { name: 'analytics-console', system: '数据分析平台', type: 'React / TypeScript', repository: 'data/analytics-console', owner: '陈琳', status: '维护中' },
      { name: 'report-worker', system: '数据分析平台', type: 'Java / Spring', repository: 'data/report-worker', owner: '周宁', status: '运行中' },
    ],
  },
  pipelines: {
    key: 'pipelines',
    path: 'pipelines',
    title: '流水线管理',
    description: '按应用和环境管理构建、测试、部署流程，并查看最近一次执行状态。',
    group: '研发交付',
    primaryLabel: '流水线名称',
    columns: [
      { key: 'name', label: '流水线' },
      { key: 'application', label: '所属应用' },
      { key: 'environment', label: '环境' },
      { key: 'branch', label: '代码分支' },
      { key: 'lastRun', label: '最近运行' },
      { key: 'status', label: '运行状态' },
    ],
    records: [
      { name: 'Web 主干构建', application: 'workspace-web', environment: '测试环境', branch: 'develop', lastRun: '12 分钟前', status: '成功' },
      { name: 'API 生产发布', application: 'workspace-api', environment: '生产环境', branch: 'main', lastRun: '今天 09:32', status: '待运行' },
      { name: '报表服务部署', application: 'report-worker', environment: '预发环境', branch: 'release/2.4', lastRun: '昨天 18:05', status: '失败' },
    ],
  },
  iterations: {
    key: 'iterations',
    path: 'iterations',
    title: '迭代管理',
    description: '围绕部门和周期组织迭代，集中跟踪负责人、任务进度与交付目标。',
    group: '研发交付',
    primaryLabel: '迭代名称',
    columns: [
      { key: 'name', label: '迭代名称' },
      { key: 'department', label: '所属部门' },
      { key: 'period', label: '周期' },
      { key: 'owner', label: '项目负责人' },
      { key: 'progress', label: '任务进度' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '工作台体验优化', department: '平台研发部', period: '2026.12', owner: '王建', progress: '12 / 18', status: '进行中' },
      { name: '数据报表升级', department: '数据产品部', period: '2026.12', owner: '陈琳', progress: '8 / 15', status: '进行中' },
      { name: '统一认证改造', department: '平台研发部', period: '2026.11', owner: '赵凯', progress: '10 / 10', status: '已完成' },
    ],
  },
  testing: {
    key: 'testing',
    path: 'testing',
    title: '测试管理',
    description: '沉淀测试用例与测试计划，让团队成员能围绕迭代持续验证交付质量。',
    group: '研发交付',
    primaryLabel: '测试计划',
    columns: [
      { key: 'name', label: '测试计划' },
      { key: 'application', label: '关联应用' },
      { key: 'cases', label: '用例数' },
      { key: 'passRate', label: '通过率' },
      { key: 'owner', label: '测试负责人' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '工作台 12 月回归', application: 'workspace-web', cases: 46, passRate: '93.5%', owner: '孙悦', status: '进行中' },
      { name: '认证服务冒烟测试', application: 'workspace-api', cases: 18, passRate: '100%', owner: '何敏', status: '已完成' },
      { name: '报表导出兼容性', application: 'report-worker', cases: 24, passRate: '79.2%', owner: '孙悦', status: '待处理' },
    ],
  },
  repositories: {
    key: 'repositories',
    path: 'repositories',
    title: '仓库管理',
    description: '集中查看应用关联的代码仓库、默认分支和最近提交信息。',
    group: '资源中心',
    primaryLabel: '仓库名称',
    columns: [
      { key: 'name', label: '仓库' },
      { key: 'application', label: '关联应用' },
      { key: 'provider', label: '代码平台' },
      { key: 'defaultBranch', label: '默认分支' },
      { key: 'lastCommit', label: '最近提交' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: 'integration/workspace-web', application: 'workspace-web', provider: 'GitLab', defaultBranch: 'main', lastCommit: 'feat: update overview', status: '已同步' },
      { name: 'integration/workspace-api', application: 'workspace-api', provider: 'GitLab', defaultBranch: 'main', lastCommit: 'fix: token refresh', status: '已同步' },
      { name: 'data/report-worker', application: 'report-worker', provider: 'GitHub', defaultBranch: 'master', lastCommit: 'chore: bump version', status: '待授权' },
    ],
  },
  machines: {
    key: 'machines',
    path: 'machines',
    title: '机器管理',
    description: '维护服务器资产、运行状态和所属环境，为后续资源申请与部署调度预留入口。',
    group: '资源中心',
    primaryLabel: '机器名称',
    columns: [
      { key: 'name', label: '机器名称' },
      { key: 'address', label: '内网地址' },
      { key: 'environment', label: '环境' },
      { key: 'spec', label: '规格' },
      { key: 'cpu', label: 'CPU 使用率' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: 'prod-app-01', address: '10.20.1.21', environment: '生产环境', spec: '8C / 16G', cpu: '34%', status: '在线' },
      { name: 'stage-api-01', address: '10.20.2.15', environment: '预发环境', spec: '4C / 8G', cpu: '22%', status: '在线' },
      { name: 'test-runner-03', address: '10.20.3.43', environment: '测试环境', spec: '8C / 32G', cpu: '68%', status: '维护中' },
    ],
  },
  orchestration: {
    key: 'orchestration',
    path: 'orchestration',
    title: '编排管理',
    description: '将多个应用的发布动作组织为有序流程，支持依赖关系和执行状态预览。',
    group: '研发交付',
    primaryLabel: '编排名称',
    columns: [
      { key: 'name', label: '编排名称' },
      { key: 'steps', label: '执行步骤' },
      { key: 'trigger', label: '触发方式' },
      { key: 'owner', label: '负责人' },
      { key: 'lastRun', label: '最近执行' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '工作台全量发布', steps: 'API → Web → 验证', trigger: '手动触发', owner: '王建', lastRun: '昨天 16:20', status: '已完成' },
      { name: '报表服务联动部署', steps: 'Worker → API → 冒烟测试', trigger: '流水线完成', owner: '陈琳', lastRun: '今天 10:12', status: '进行中' },
      { name: '预发环境回归', steps: '清理 → 部署 → 测试', trigger: '定时触发', owner: '孙悦', lastRun: '今天 08:00', status: '成功' },
    ],
  },
  tasks: {
    key: 'tasks',
    path: 'tasks',
    title: '任务管理',
    description: '统一管理定时任务、触发规则和最近执行记录。',
    group: '研发交付',
    primaryLabel: '任务名称',
    columns: [
      { key: 'name', label: '任务名称' },
      { key: 'schedule', label: '执行计划' },
      { key: 'target', label: '执行目标' },
      { key: 'nextRun', label: '下次执行' },
      { key: 'lastRun', label: '上次结果' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '每周主干自动发布', schedule: '每周六 06:00', target: 'workspace-web / main', nextRun: '12 月 12 日 06:00', lastRun: '成功', status: '已启用' },
      { name: '生产日志归档', schedule: '每天 01:30', target: '生产集群', nextRun: '明天 01:30', lastRun: '成功', status: '已启用' },
      { name: '测试环境资源清理', schedule: '工作日 20:00', target: '测试环境', nextRun: '今天 20:00', lastRun: '失败', status: '已暂停' },
    ],
  },
  departments: {
    key: 'departments',
    path: 'departments',
    title: '部门管理',
    description: '维护组织部门、负责人和团队成员，为项目协作与权限分配提供基础信息。',
    group: '组织与治理',
    primaryLabel: '部门名称',
    columns: [
      { key: 'name', label: '部门名称' },
      { key: 'leader', label: '部门负责人' },
      { key: 'members', label: '成员人数' },
      { key: 'projects', label: '负责系统' },
      { key: 'updatedAt', label: '更新时间' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '平台研发部', leader: '王建', members: 12, projects: '集成工作台', updatedAt: '2026-12-06', status: '正常' },
      { name: '数据产品部', leader: '陈琳', members: 9, projects: '数据分析平台', updatedAt: '2026-12-04', status: '正常' },
      { name: '质量保障部', leader: '孙悦', members: 6, projects: '全平台', updatedAt: '2026-11-28', status: '正常' },
    ],
  },
  logs: {
    key: 'logs',
    path: 'logs',
    title: '日志管理',
    description: '按应用、级别和时间定位运行日志，文件下载能力将在后端接入后开放。',
    group: '组织与治理',
    primaryLabel: '日志主题',
    columns: [
      { key: 'time', label: '时间' },
      { key: 'application', label: '应用' },
      { key: 'level', label: '级别' },
      { key: 'message', label: '日志摘要' },
      { key: 'traceId', label: 'Trace ID' },
      { key: 'status', label: '结果' },
    ],
    records: [
      { time: '10:42:18', application: 'workspace-api', level: 'INFO', message: '用户认证请求处理完成', traceId: 'tr-9f4a82d1', status: '正常' },
      { time: '10:39:02', application: 'report-worker', level: 'WARN', message: '报表任务等待下游响应超时', traceId: 'tr-a81d30c7', status: '需关注' },
      { time: '10:31:46', application: 'workspace-web', level: 'ERROR', message: '静态资源上传失败，存储服务不可用', traceId: 'tr-4d0c2b99', status: '异常' },
    ],
  },
  permissions: {
    key: 'permissions',
    path: 'permissions',
    title: '权限管理',
    description: '规划用户、角色和资源授权关系，当前展示结构示例，不会修改真实账号权限。',
    group: '组织与治理',
    primaryLabel: '角色名称',
    columns: [
      { key: 'name', label: '角色名称' },
      { key: 'scope', label: '授权范围' },
      { key: 'members', label: '成员数' },
      { key: 'permissions', label: '权限项' },
      { key: 'updatedAt', label: '最近更新' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '平台管理员', scope: '全部系统', members: 2, permissions: '全部权限', updatedAt: '2026-12-01', status: '已启用' },
      { name: '项目负责人', scope: '所属系统', members: 8, permissions: '应用 / 流水线 / 迭代', updatedAt: '2026-11-22', status: '已启用' },
      { name: '开发成员', scope: '授权应用', members: 26, permissions: '查看 / 任务 / 测试', updatedAt: '2026-11-22', status: '已启用' },
    ],
  },
  settings: {
    key: 'settings',
    path: 'settings',
    title: '配置管理',
    description: '为平台预留环境变量、全局参数和集成配置的统一管理入口。',
    group: '组织与治理',
    primaryLabel: '配置名称',
    columns: [
      { key: 'name', label: '配置名称' },
      { key: 'key', label: '配置标识' },
      { key: 'scope', label: '作用范围' },
      { key: 'environment', label: '环境' },
      { key: 'updatedAt', label: '最近更新' },
      { key: 'status', label: '状态' },
    ],
    records: [
      { name: '默认构建镜像', key: 'BUILD_IMAGE', scope: '全局', environment: '全部环境', updatedAt: '2026-12-03', status: '已配置' },
      { name: '制品保留天数', key: 'ARTIFACT_TTL_DAYS', scope: '流水线', environment: '生产环境', updatedAt: '2026-11-29', status: '已配置' },
      { name: '通知 Webhook', key: 'NOTIFY_WEBHOOK', scope: '系统', environment: '预发环境', updatedAt: '2026-11-18', status: '待配置' },
    ],
  },
}
