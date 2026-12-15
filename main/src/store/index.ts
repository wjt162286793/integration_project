import { defineStore } from 'pinia'
import type { AuthUser } from '@/api'

export const userStore = defineStore('userInfo', {
  state: () => ({ user: null as AuthUser | null }),
  actions: {
    setUser(user: AuthUser) { this.user = user },
  },
})
