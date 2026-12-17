

<template>
  <el-config-provider :locale="elementLocale">
    <div v-if="checkingSession" class="session-loading">正在验证统一登录状态...</div>
    <LoginPage v-else-if="!isAuthenticated" @authenticated="isAuthenticated = true" />
    <ChatCom v-else />
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElConfigProvider, ElMessage } from 'element-plus'
import en from 'element-plus/es/locale/lang/en'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { defineAsyncComponent } from 'vue'
const ChatCom = defineAsyncComponent(() => import('@/pages/chatCom.vue'))
import LoginPage from '@/pages/Login.vue'
import { getUserInfoApi } from '@/api/auth'
import { clearAuthToken, getAuthToken } from '../../shared/auth-runtime'
import { getUiPreferences, subscribeUiPreferences } from '../../shared/ui-runtime'

const preferences = ref(getUiPreferences())
const elementLocale = computed(() => preferences.value.locale === 'en-US' ? en : zhCn)
const unsubscribe = subscribeUiPreferences((next) => { preferences.value = next })
onBeforeUnmount(unsubscribe)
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
