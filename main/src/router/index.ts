
import { createRouter, createWebHistory } from 'vue-router'
import { reqUserInfoApi } from '@/api'
import { userStore } from '@/store'
import { clearAuthToken, getAuthToken } from '../../../shared/auth-runtime'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/Login.vue'),
  },
  {
    path: '/',
    component: () => import('@/pages/Portal.vue'),
    redirect: { name: 'console' },
    children: [
      {
        path: 'console',
        name: 'console',
        component: () => import('@/pages/Console.vue'),
      },
      {
        path: 'settings',
        name: 'settings',
        component: () => import('@/pages/Settings.vue'),
      },
      {
        path: 'exchange',
        name: 'exchange',
        component: () => import('@/pages/exchange.vue'),
      },
      {
        path: 'bigdata',
        name: 'bigdata',
        component: () => import('@/pages/bigdata.vue'),
      },
      {
        path: 'aisystem',
        name: 'aisystem',
        component: () => import('@/pages/aisystem.vue'),
      },
      {
        path: 'devops',
        name: 'devops',
        component: () => import('@/pages/devops.vue'),
      },
    ],
  },
  {
    path: '/portal',
    redirect: { name: 'console' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: { name: 'console' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const token = getAuthToken()
  const store = userStore()
  if (!token) {
    store.$reset()
    return to.name === 'login' || { name: 'login' }
  }
  if (store.user?.token !== token) {
    store.$reset()
    try {
      const result = await reqUserInfoApi()
      if (token !== getAuthToken()) return false
      if (result.code !== 200) {
        if ([7001, 7002].includes(result.code)) clearAuthToken()
        return to.name === 'login' || { name: 'login' }
      }
      store.setUser(result.data)
    } catch {
      return to.name === 'login' || { name: 'login' }
    }
  }
  if (to.name === 'login') return { name: 'console' }
  if (['exchange', 'bigdata', 'aisystem'].includes(String(to.name)) &&
      !userStore().user?.appRuleList.includes(String(to.name))) return { name: 'console' }
  return true
})

window.addEventListener('storage', (event) => {
  if (!event.key || event.key === 'intergration_token') window.location.reload()
})
window.addEventListener('integration:logout', () => {
  userStore().$reset()
  if (location.pathname !== '/login') window.location.replace('/login')
})

export default router
