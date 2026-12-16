<template>
  <header class="topbar">
    <div class="breadcrumbs">
      <span>DevOps 平台</span><el-icon><ArrowRight /></el-icon><strong>{{ pageTitle }}</strong>
    </div>
    <div class="topbar-actions">
      <el-input
        v-model="searchText"
        class="global-search"
        :prefix-icon="Search"
        placeholder="搜索管理模块..."
        @keyup.enter="searchModule"
      >
        <template #suffix><kbd>↵</kbd></template>
      </el-input>
      <el-tooltip content="通知中心" placement="bottom">
        <el-button class="icon-action" circle :icon="Bell" @click="showNotifications" />
      </el-tooltip>
      <span class="topbar-divider" />
      <el-dropdown trigger="click" @command="handleCommand">
        <button class="profile-button">
          <span class="profile-avatar">管</span>
          <span class="profile-copy"><strong>平台管理员</strong><small>系统管理</small></span>
          <el-icon class="profile-chevron"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile">账号信息</el-dropdown-item>
            <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ElButton, ElDropdown, ElDropdownItem, ElDropdownMenu, ElIcon, ElInput, ElTooltip } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dropdown/style/css'
import 'element-plus/es/components/dropdown-item/style/css'
import 'element-plus/es/components/dropdown-menu/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/tooltip/style/css'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowDown, ArrowRight, Bell, Search } from '@element-plus/icons-vue'
import { clearAuthToken } from '../../../shared/auth-runtime'
import { logoutDevopsApi } from '@/api/devops'
import { moduleDefinitions, moduleGroups } from '@/data/moduleRegistry'

const route = useRoute()
const router = useRouter()
const searchText = ref('')
const pageTitle = computed(() => String(route.meta.title ?? '工作台概览'))

const searchModule = () => {
  const query = searchText.value.trim()
  if (!query) return
  const match = Object.values(moduleDefinitions).find((module) => module.title.includes(query))
    ?? moduleGroups.flatMap((group) => group.items).find((item) => item.label.includes(query))
  if (match) {
    const path = 'path' in match && match.path.startsWith('/dashboard') ? match.path : `/dashboard/${match.path}`
    router.push(path)
    searchText.value = ''
  } else {
    ElMessage.info('没有找到匹配的管理模块')
  }
}

const showNotifications = () => ElMessage.info('目前没有新的系统通知')

const handleCommand = async (command: string) => {
  if (command === 'logout') {
    try {
      await logoutDevopsApi()
    } catch {
      ElMessage.warning('已退出当前页面，但服务端未能确认会话撤销')
    } finally {
      clearAuthToken()
      await router.replace('/login')
    }
    return
  }
  ElMessage.info('账号中心将在后续版本开放')
}
</script>

<style scoped>
.topbar { position: sticky; z-index: 10; top: 0; display: flex; height: 64px; align-items: center; justify-content: space-between; padding: 0 28px; border-bottom: 1px solid #e9edf3; background: rgb(255 255 255 / 94%); backdrop-filter: blur(12px); }
.breadcrumbs { display: flex; align-items: center; gap: 9px; color: #99a3b2; font-size: 11px; }
.breadcrumbs .el-icon { color: #bdc4cf; font-size: 10px; }
.breadcrumbs strong { color: #344158; font-size: 11px; font-weight: 600; }
.topbar-actions { display: flex; align-items: center; gap: 14px; }
.global-search { width: 232px; }
.global-search :deep(.el-input__wrapper) { min-height: 33px; border-radius: 7px; background: #f6f8fb; box-shadow: 0 0 0 1px #eef0f4 inset; }
.global-search :deep(.el-input__inner) { color: #55637a; font-size: 10px; }
.global-search :deep(.el-input__prefix-inner) { color: #9ba6b5; }
kbd { padding: 1px 5px; border: 1px solid #e4e8ef; border-radius: 4px; background: #fff; color: #9aa4b2; font: 9px/1.4 inherit; }
.icon-action { width: 32px; height: 32px; border: 1px solid #edf0f5; color: #7d899d; }
.icon-action:hover { border-color: #d7e1fa; background: #f6f8ff; color: #4e77dc; }
.topbar-divider { width: 1px; height: 27px; background: #edf0f4; }
.profile-button { display: flex; align-items: center; gap: 9px; padding: 2px 0; border: 0; background: transparent; color: inherit; cursor: pointer; text-align: left; }
.profile-avatar { display: grid; width: 32px; height: 32px; place-items: center; border: 1px solid #dce7ff; border-radius: 10px; background: #edf3ff; color: #5279d1; font-size: 12px; font-weight: 650; }
.profile-copy { display: flex; flex-direction: column; gap: 2px; }
.profile-copy strong { color: #4a586e; font-size: 10px; font-weight: 600; }
.profile-copy small { color: #a2abba; font-size: 9px; }
.profile-chevron { color: #9ca6b4; font-size: 10px; }
@media (max-width: 680px) {
  .topbar { height: 58px; padding: 0 14px; }
  .topbar-actions { gap: 9px; }
  .global-search { width: 145px; }
  .profile-copy, .profile-chevron, .topbar-divider { display: none; }
}
</style>
