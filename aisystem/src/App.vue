

<template>
    <div v-if="checkingSession" class="session-loading">正在验证统一登录状态...</div>
    <LoginPage v-else-if="!isAuthenticated" @authenticated="isAuthenticated = true" />
    <ChatCom v-else />
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineAsyncComponent } from 'vue'
const ChatCom = defineAsyncComponent(() => import('@/pages/chatCom.vue'))
import LoginPage from '@/pages/Login.vue'
import { getUserInfoApi } from '@/api/auth'
import { clearAuthToken, getAuthToken } from '../../shared/auth-runtime'

const checkingSession = ref(true)
const isAuthenticated = ref(false)

onMounted(async () => {
  const token = getAuthToken()
  if (!token) {
    checkingSession.value = false
    return
  }

  try {
    const response = await getUserInfoApi()
    if (response.code === 200 && response.data?.appRuleList?.includes('aisystem')) {
      isAuthenticated.value = true
    } else if (response.code === 7001 || response.code === 7002) {
      clearAuthToken()
    } else {
      ElMessage.error('当前账号没有 AI 系统访问权限')
    }
  } catch {
    ElMessage.error('无法验证登录状态，请检查网络后重试')
  } finally {
    checkingSession.value = false
  }
})
</script>

<style scoped>
.session-loading {
  display: grid;
  min-height: 100vh;
  place-items: center;
  color: #758198;
  background: #f4f6fa;
  font-size: 14px;
}
</style>
