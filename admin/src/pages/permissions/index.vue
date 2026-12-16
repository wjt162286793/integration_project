<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <div class="eyebrow">组织与治理 / 权限管理</div>
        <h1>权限管理</h1>
        <p>查看各角色对各功能模块的控制粒度，并为具体用户就地调整其所属角色。</p>
      </div>
    </div>

    <el-tabs v-model="activeTab" class="perm-tabs">
      <el-tab-pane label="角色矩阵" name="matrix">
        <div class="dv-card pad-0">
          <el-table v-loading="matrixLoading" :data="matrix" border class="matrix-table">
            <el-table-column prop="role" label="角色" width="140" fixed />
            <el-table-column
              v-for="key in moduleKeys"
              :key="key"
              :label="MODULE_LABELS[key]"
              width="110"
              align="center"
            >
              <template #default="{ row }">
                <el-tag size="small" effect="light" :type="valueType(row.modules[key])">
                  {{ valueLabel(row.modules[key]) }}
                </el-tag>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无权限矩阵" :image-size="70" />
            </template>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="用户授权" name="users">
        <div class="dv-card pad-0">
          <el-table v-loading="usersLoading" :data="users">
            <el-table-column prop="name" label="姓名" width="120" />
            <el-table-column label="账号" width="150">
              <template #default="{ row }">
                <span class="dv-mono">{{ row.account }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="department" label="部门" min-width="150" />
            <el-table-column label="角色" width="220">
              <template #default="{ row }">
                <el-select :model-value="row.roleKey" size="small" @change="changeRole(row, $event)">
                  <el-option v-for="role in roleOptions" :key="role.roleKey" :label="role.role" :value="role.roleKey" />
                </el-select>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无用户" :image-size="70" />
            </template>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>
  </section>
</template>

<script setup lang="ts">
import { ElEmpty, ElOption, ElSelect, ElTabPane, ElTable, ElTableColumn, ElTabs, ElTag } from 'element-plus'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/tab-pane/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tabs/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getPermissionMatrixApi,
  listPermissionUsersApi,
  updatePermissionUserApi,
  type PermissionUser,
  type RoleMatrixRow,
} from '@/api/devops'

const activeTab = ref('matrix')
const matrixLoading = ref(false)
const usersLoading = ref(false)
const matrix = ref<RoleMatrixRow[]>([])
const users = ref<PermissionUser[]>([])

const MODULE_LABELS: Record<string, string> = {
  systems: '系统管理',
  applications: '应用管理',
  pipelines: '流水线管理',
  iterations: '迭代管理',
  departments: '部门管理',
  testing: '测试管理',
  repositories: '仓库管理',
  machines: '机器管理',
  orchestration: '编排管理',
  tasks: '任务管理',
  logs: '日志管理',
  permissions: '权限管理',
  settings: '配置管理',
}

const moduleKeys = Object.keys(MODULE_LABELS)

const VALUE_LABELS: Record<string, string> = {
  all: '完全控制',
  edit: '可编辑',
  view: '只读',
  run: '可执行',
  apply: '可申请',
  none: '无权限',
}

const VALUE_TYPES: Record<string, 'success' | 'primary' | 'info' | 'warning' | 'danger'> = {
  all: 'success',
  edit: 'primary',
  view: 'info',
  run: 'warning',
  apply: 'warning',
  none: 'danger',
}

const roleOptions = computed(() =>
  matrix.value.map((row) => ({ role: row.role, roleKey: row.roleKey })),
)

function valueLabel(value: string) {
  return VALUE_LABELS[value] ?? value
}

function valueType(value: string): 'success' | 'primary' | 'info' | 'warning' | 'danger' {
  return VALUE_TYPES[value] ?? 'info'
}

async function loadMatrix() {
  matrixLoading.value = true
  try {
    const data = await getPermissionMatrixApi()
    matrix.value = data.roles
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    matrixLoading.value = false
  }
}

async function loadUsers() {
  usersLoading.value = true
  try {
    const data = await listPermissionUsersApi()
    users.value = data.items
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    usersLoading.value = false
  }
}

async function changeRole(row: PermissionUser, roleKey: string) {
  const role = roleOptions.value.find((item) => item.roleKey === roleKey)
  if (!role) return
  try {
    const updated = await updatePermissionUserApi(row.id, { role: role.role, roleKey })
    row.role = updated.role
    row.roleKey = updated.roleKey
    ElMessage.success('角色已更新')
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

onMounted(() => {
  loadMatrix()
  loadUsers()
})
</script>

<style scoped>
.perm-tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
}
.matrix-table {
  width: 100%;
}
.matrix-table :deep(.el-tag) {
  font-size: 10px;
}
</style>
