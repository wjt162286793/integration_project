import { createRouter, createWebHistory } from 'vue-router'
import { getDevopsUserInfoApi } from '@/api/auth'
import { clearAuthToken, getAuthToken } from '../../../shared/auth-runtime'

const routes = [
  { path: '/', redirect: '/login' },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/pages/login/index.vue'),
    meta: { title: '登录', requiresAuth: false },
  },
  {
    path: '/dashboard',
    component: () => import('@/pages/dashboard/index.vue'),
    meta: { title: '工作台', requiresAuth: true },
    children: [
      { path: '', redirect: { name: 'Overview' } },
      { path: 'overview', name: 'Overview', component: () => import('@/pages/overview/index.vue'), meta: { title: '工作台概览' } },

      // 资源中心
      { path: 'systems', name: 'Systems', component: () => import('@/pages/systems/index.vue'), meta: { title: '系统管理' } },
      { path: 'applications', name: 'Applications', component: () => import('@/pages/applications/index.vue'), meta: { title: '应用管理' } },
      { path: 'applications/:id', name: 'ApplicationDetail', component: () => import('@/pages/applications/detail.vue'), meta: { title: '应用详情' } },
      { path: 'repositories', name: 'Repositories', component: () => import('@/pages/repositories/index.vue'), meta: { title: '仓库管理' } },
      { path: 'machines', name: 'Machines', component: () => import('@/pages/machines/index.vue'), meta: { title: '机器管理' } },

      // 研发交付
      { path: 'pipelines', name: 'Pipelines', component: () => import('@/pages/pipelines/index.vue'), meta: { title: '流水线管理' } },
      { path: 'pipelines/:id', name: 'PipelineDetail', component: () => import('@/pages/pipelines/detail.vue'), meta: { title: '流水线详情' } },
      { path: 'iterations', name: 'Iterations', component: () => import('@/pages/iterations/index.vue'), meta: { title: '迭代管理' } },
      { path: 'testing', name: 'Testing', component: () => import('@/pages/testing/index.vue'), meta: { title: '测试管理' } },
      { path: 'orchestration', name: 'Orchestration', component: () => import('@/pages/orchestration/index.vue'), meta: { title: '编排管理' } },
      { path: 'tasks', name: 'Tasks', component: () => import('@/pages/tasks/index.vue'), meta: { title: '任务管理' } },

      // 组织与治理
      { path: 'departments', name: 'Departments', component: () => import('@/pages/departments/index.vue'), meta: { title: '部门管理' } },
      { path: 'logs', name: 'Logs', component: () => import('@/pages/logs/index.vue'), meta: { title: '日志管理' } },
      { path: 'permissions', name: 'Permissions', component: () => import('@/pages/permissions/index.vue'), meta: { title: '权限管理' } },
      { path: 'settings', name: 'Settings', component: () => import('@/pages/settings/index.vue'), meta: { title: '配置管理' } },
      { path: 'settings/form-designer', name: 'FormDesigner', component: () => import('@/pages/form-designer/index.vue'), meta: { title: '表单配置器' } },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

let verifiedToken: string | null = null

router.beforeEach(async (to) => {
  if (window.__POWERED_BY_WUJIE__) {
    return to.name === 'Login' ? { name: 'Overview' } : true
  }

  const token = getAuthToken()
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth === true)

  if (!requiresAuth && to.name !== 'Login') return true
  if (!token) {
    verifiedToken = null
    return requiresAuth ? { name: 'Login', query: { redirect: to.fullPath } } : true
  }
  if (verifiedToken === token) return to.name === 'Login' ? { name: 'Overview' } : true

  try {
    const response = await getDevopsUserInfoApi(token)
    if (response.code === 200) {
      verifiedToken = token
      return to.name === 'Login' ? { name: 'Overview' } : true
    }
    if (response.code === 7001 || response.code === 7002) {
      clearAuthToken()
      verifiedToken = null
    }
  } catch {
    verifiedToken = null
  }

  return requiresAuth ? { name: 'Login', query: { redirect: to.fullPath } } : true
})

export default router
