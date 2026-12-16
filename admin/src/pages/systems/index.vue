<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>系统管理</h1>
        <p>统一维护业务系统的基础信息、负责团队与交付编排策略，掌握每个系统的应用规模与运行状态。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" :icon="Plus" @click="openCreate">新建系统</el-button>
      </div>
    </div>

    <div class="dv-stat-grid">
      <div class="dv-stat">
        <div class="label">系统总数</div>
        <div class="value">{{ stats.total }}</div>
        <div class="caption">已登记的业务系统</div>
      </div>
      <div class="dv-stat">
        <div class="label">运行中</div>
        <div class="value">{{ stats.running }}</div>
        <div class="caption">状态为运行中</div>
      </div>
      <div class="dv-stat">
        <div class="label">规划中</div>
        <div class="value">{{ stats.planning }}</div>
        <div class="caption">尚未上线的系统</div>
      </div>
      <div class="dv-stat">
        <div class="label">应用总数</div>
        <div class="value">{{ stats.apps }}</div>
        <div class="caption">关联应用累计</div>
      </div>
    </div>

    <div class="dv-toolbar">
      <div class="dv-filters">
        <el-radio-group v-model="scope" @change="load">
          <el-radio-button value="all">全部</el-radio-button>
          <el-radio-button value="mine">我创建的</el-radio-button>
          <el-radio-button value="joined">我参与的</el-radio-button>
          <el-radio-button value="favorite">我的收藏</el-radio-button>
        </el-radio-group>
      </div>
      <el-input
        v-model="keyword"
        class="sys-search"
        placeholder="搜索系统名称或标识"
        clearable
        @keyup.enter="load"
        @clear="load"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
    </div>

    <section v-loading="loading" class="sys-grid">
      <div v-for="item in items" :key="item.id" class="dv-card sys-card">
        <div class="sys-card-head">
          <div class="sys-title">
            <strong>{{ item.name }}</strong>
            <span class="dv-mono">{{ item.key }}</span>
          </div>
          <el-icon
            class="sys-fav"
            :class="{ active: item.favorite }"
            :title="item.favorite ? '取消收藏' : '收藏'"
            @click="toggleFavorite(item)"
          >
            <StarFilled v-if="item.favorite" />
            <Star v-else />
          </el-icon>
        </div>

        <div class="sys-badges">
          <el-tag :type="statusTagType(item.status)" effect="light" round size="small">{{ item.status }}</el-tag>
          <span class="dv-caption">{{ item.applications }} 个应用</span>
        </div>

        <div class="sys-meta">
          <div><span>负责人</span><strong>{{ item.owner || '—' }}</strong></div>
          <div><span>所属部门</span><strong>{{ item.department || '—' }}</strong></div>
          <div><span>应用数量</span><strong>{{ item.applications }}</strong></div>
          <div><span>更新时间</span><strong>{{ item.updatedAt || '—' }}</strong></div>
        </div>

        <div class="sys-actions">
          <el-button link type="primary" @click="viewApplications(item)">查看应用</el-button>
          <el-button link type="primary" @click="openOrchestration(item)">编排策略</el-button>
          <el-button link type="primary" @click="openEdit(item)">编辑</el-button>
          <el-button link type="danger" @click="remove(item)">删除</el-button>
        </div>
      </div>
    </section>

    <el-empty v-if="!loading && !items.length" description="暂无系统数据" />

    <el-dialog v-model="formVisible" :title="formMode === 'create' ? '新建系统' : '编辑系统'" width="580px">
      <el-form :model="form" label-width="92px">
        <el-form-item label="系统名称" required>
          <el-input v-model="form.name" placeholder="请输入系统名称" />
        </el-form-item>
        <el-form-item label="系统标识">
          <el-input v-model="form.key" placeholder="例如 workspace-web" />
        </el-form-item>
        <el-form-item label="所属部门">
          <el-select v-model="form.departmentId" placeholder="请选择部门" clearable class="w-full">
            <el-option v-for="d in departmentOptions" :key="d.id" :label="d.label" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="form.owner" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" placeholder="请选择状态" class="w-full">
            <el-option v-for="s in statusOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="系统简介" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="orchVisible" title="编排策略" width="520px">
      <el-form :model="orchForm" label-width="92px">
        <el-form-item label="编排模式">
          <el-radio-group v-model="orchForm.mode">
            <el-radio value="串行">串行</el-radio>
            <el-radio value="并行">并行</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="策略描述">
          <el-input v-model="orchForm.description" type="textarea" :rows="3" placeholder="描述该系统的部署编排策略" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="orchVisible = false">取消</el-button>
        <el-button type="primary" :loading="orchSubmitting" @click="submitOrchestration">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElEmpty, ElForm, ElFormItem, ElIcon, ElInput, ElOption, ElRadio, ElRadioButton, ElRadioGroup, ElSelect, ElTag } from 'element-plus'
import { Search, Star, StarFilled } from '@element-plus/icons-vue'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/radio/style/css'
import 'element-plus/es/components/radio-button/style/css'
import 'element-plus/es/components/radio-group/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  createSystemApi,
  deleteSystemApi,
  getDepartmentTreeApi,
  listSystemsApi,
  updateSystemApi,
  updateSystemOrchestrationApi,
  type DepartmentNode,
  type SystemItem,
} from '@/api/devops'

const router = useRouter()

const statusOptions = ['规划中', '运行中', '维护中', '已下线']

const loading = ref(false)
const items = ref<SystemItem[]>([])
const scope = ref('all')
const keyword = ref('')

const stats = computed(() => {
  let running = 0
  let planning = 0
  let apps = 0
  for (const item of items.value) {
    if (item.status === '运行中') running += 1
    if (item.status === '规划中') planning += 1
    apps += item.applications ?? 0
  }
  return { total: items.value.length, running, planning, apps }
})

function statusTagType(status: string): 'success' | 'warning' | 'info' | 'danger' {
  if (status === '运行中') return 'success'
  if (status === '维护中') return 'warning'
  if (status === '已下线') return 'danger'
  return 'info'
}

async function load() {
  loading.value = true
  try {
    const data = await listSystemsApi({ scope: scope.value, keyword: keyword.value || undefined })
    items.value = data.items
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

async function toggleFavorite(item: SystemItem) {
  try {
    await updateSystemApi(item.id, { favorite: !item.favorite })
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

function viewApplications(item: SystemItem) {
  router.push(`/dashboard/applications?systemId=${item.id}`)
}

async function remove(item: SystemItem) {
  try {
    await ElMessageBox.confirm(`确定删除系统「${item.name}」吗？`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteSystemApi(item.id)
    ElMessage.success('删除成功')
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

interface SystemForm {
  name: string
  key: string
  departmentId: string
  owner: string
  status: string
  description: string
}

function createEmptyForm(): SystemForm {
  return { name: '', key: '', departmentId: '', owner: '', status: '规划中', description: '' }
}

const formVisible = ref(false)
const formMode = ref<'create' | 'edit'>('create')
const editingId = ref('')
const submitting = ref(false)
const form = reactive<SystemForm>(createEmptyForm())

function openCreate() {
  formMode.value = 'create'
  editingId.value = ''
  Object.assign(form, createEmptyForm())
  formVisible.value = true
}

function openEdit(item: SystemItem) {
  formMode.value = 'edit'
  editingId.value = item.id
  Object.assign(form, {
    name: item.name,
    key: item.key,
    departmentId: item.departmentId ?? '',
    owner: item.owner,
    status: item.status,
    description: item.description ?? '',
  })
  formVisible.value = true
}

async function submitForm() {
  if (!form.name.trim()) {
    ElMessage.warning('请输入系统名称')
    return
  }
  submitting.value = true
  try {
    const payload: Partial<SystemItem> = {
      name: form.name.trim(),
      key: form.key.trim(),
      departmentId: form.departmentId || undefined,
      owner: form.owner.trim(),
      status: form.status,
      description: form.description,
    }
    if (formMode.value === 'create') {
      await createSystemApi(payload)
      ElMessage.success('创建成功')
    } else {
      await updateSystemApi(editingId.value, payload)
      ElMessage.success('更新成功')
    }
    formVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

interface DeptOption {
  id: string
  label: string
}

const departmentOptions = ref<DeptOption[]>([])

async function loadDepartments() {
  try {
    const tree = await getDepartmentTreeApi()
    const flat: DeptOption[] = []
    const walk = (nodes: DepartmentNode[], depth: number) => {
      for (const node of nodes) {
        flat.push({ id: node.id, label: `${'　'.repeat(depth)}${node.name}` })
        if (node.children?.length) walk(node.children, depth + 1)
      }
    }
    walk(tree, 0)
    departmentOptions.value = flat
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

const orchVisible = ref(false)
const orchSubmitting = ref(false)
const orchSystemId = ref('')
const orchForm = reactive({ mode: '串行', description: '' })

function openOrchestration(item: SystemItem) {
  orchSystemId.value = item.id
  orchForm.mode = item.orchestration?.mode || '串行'
  orchForm.description = item.orchestration?.description || ''
  orchVisible.value = true
}

async function submitOrchestration() {
  orchSubmitting.value = true
  try {
    await updateSystemOrchestrationApi(orchSystemId.value, { mode: orchForm.mode, description: orchForm.description })
    ElMessage.success('编排策略已更新')
    orchVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    orchSubmitting.value = false
  }
}

onMounted(() => {
  load()
  loadDepartments()
})
</script>

<style scoped>
.w-full {
  width: 100%;
}
.sys-search {
  width: 260px;
}
.sys-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  min-height: 80px;
}
.sys-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.sys-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.sys-title {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}
.sys-title strong {
  color: var(--dv-text-strong);
  font-size: 14px;
  font-weight: 660;
}
.sys-fav {
  color: #c3ccda;
  font-size: 17px;
  cursor: pointer;
  transition: color .15s;
}
.sys-fav:hover {
  color: #e2a53c;
}
.sys-fav.active {
  color: #f0b429;
}
.sys-badges {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sys-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 12px;
  padding-top: 12px;
  border-top: 1px solid var(--dv-line);
}
.sys-meta div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.sys-meta span {
  color: var(--dv-muted);
  font-size: 11px;
}
.sys-meta strong {
  color: #37445a;
  font-size: 12px;
  font-weight: 600;
}
.sys-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--dv-line);
}
@media (max-width: 1180px) {
  .sys-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 720px) {
  .sys-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .sys-search {
    width: 100%;
  }
}
</style>
