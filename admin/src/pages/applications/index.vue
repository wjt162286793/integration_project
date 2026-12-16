<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>应用管理</h1>
        <p>登记并维护各类技术栈的应用，配置构建与运行参数，追踪应用的状态与代码仓库。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" :icon="Plus" @click="openCreate">登记应用</el-button>
      </div>
    </div>

    <div class="dv-stat-grid app-stat-grid">
      <div class="dv-stat">
        <div class="label">应用总数</div>
        <div class="value">{{ total }}</div>
        <div class="caption">全部登记应用</div>
      </div>
      <div v-for="stat in typeStats" :key="stat.key" class="dv-stat">
        <div class="label">{{ stat.label }}</div>
        <div class="value">{{ stat.value }}</div>
        <div class="caption">{{ stat.label }} 应用</div>
      </div>
    </div>

    <div class="dv-toolbar">
      <div class="dv-filters">
        <el-radio-group v-model="typeFilter" @change="load">
          <el-radio-button value="all">全部</el-radio-button>
          <el-radio-button value="python">Python</el-radio-button>
          <el-radio-button value="node">Node</el-radio-button>
          <el-radio-button value="java">Java</el-radio-button>
          <el-radio-button value="html">HTML</el-radio-button>
        </el-radio-group>
      </div>
      <el-input
        v-model="keyword"
        class="app-search"
        placeholder="搜索应用名称"
        clearable
        @keyup.enter="load"
        @clear="load"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
    </div>

    <div class="dv-card pad-0 app-table-card">
      <el-table v-loading="loading" :data="visibleItems" style="width: 100%">
        <el-table-column label="应用名称" min-width="180">
          <template #default="{ row }">
            <el-link type="primary" :underline="false" @click="goDetail(row.id)">{{ row.name }}</el-link>
          </template>
        </el-table-column>
        <el-table-column prop="system" label="所属系统" min-width="150" />
        <el-table-column label="技术类型" width="110">
          <template #default="{ row }">
            <el-tag effect="light" round size="small">{{ row.typeLabel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="代码仓库" min-width="180">
          <template #default="{ row }">
            <span class="dv-mono">{{ row.repository }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="owner" label="负责人" width="120" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light" round size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" width="170" />
        <el-table-column label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDetail(row.id)">详情</el-button>
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无应用数据" />
        </template>
      </el-table>
    </div>

    <el-dialog v-model="createVisible" title="登记应用" width="660px" @closed="resetCreate">
      <el-steps :active="active" finish-status="success" simple class="create-steps">
        <el-step title="基本信息" />
        <el-step title="技术配置" />
      </el-steps>

      <el-form v-if="active === 0" :model="form" label-width="96px">
        <el-form-item label="应用名称" required>
          <el-input v-model="form.name" placeholder="请输入应用名称" />
        </el-form-item>
        <el-form-item label="所属系统">
          <el-select v-model="form.systemId" placeholder="请选择所属系统" clearable class="w-full">
            <el-option v-for="sys in systemOptions" :key="sys.id" :label="sys.name" :value="sys.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="form.owner" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="应用简介" />
        </el-form-item>
      </el-form>

      <el-form v-else :model="form" label-width="96px">
        <el-form-item label="技术类型">
          <el-radio-group v-model="form.type">
            <el-radio value="python">Python</el-radio>
            <el-radio value="node">Node</el-radio>
            <el-radio value="java">Java</el-radio>
            <el-radio value="html">HTML</el-radio>
          </el-radio-group>
        </el-form-item>

        <template v-if="form.type === 'python'">
          <el-form-item label="Python 版本">
            <el-select v-model="form.pythonVersion" class="w-full">
              <el-option v-for="v in pythonVersions" :key="v" :label="v" :value="v" />
            </el-select>
          </el-form-item>
          <el-form-item label="包管理器">
            <el-radio-group v-model="form.packageManager">
              <el-radio value="pip">pip</el-radio>
              <el-radio value="poetry">poetry</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="启动命令">
            <el-input v-model="form.startCommand" placeholder="uvicorn app.main:app --port 8080" />
          </el-form-item>
        </template>

        <template v-else-if="form.type === 'node'">
          <el-form-item label="Node 版本">
            <el-select v-model="form.nodeVersion" class="w-full">
              <el-option v-for="v in nodeVersions" :key="v" :label="v" :value="v" />
            </el-select>
          </el-form-item>
          <el-form-item label="包管理器">
            <el-radio-group v-model="form.packageManager">
              <el-radio value="npm">npm</el-radio>
              <el-radio value="yarn">yarn</el-radio>
              <el-radio value="pnpm">pnpm</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="构建命令">
            <el-input v-model="form.buildCommand" placeholder="npm run build" />
          </el-form-item>
          <el-form-item label="产物目录">
            <el-input v-model="form.outputDir" placeholder="dist" />
          </el-form-item>
        </template>

        <template v-else-if="form.type === 'java'">
          <el-form-item label="JDK 版本">
            <el-select v-model="form.jdkVersion" class="w-full">
              <el-option v-for="v in jdkVersions" :key="v" :label="v" :value="v" />
            </el-select>
          </el-form-item>
          <el-form-item label="构建工具">
            <el-radio-group v-model="form.buildTool">
              <el-radio value="maven">maven</el-radio>
              <el-radio value="gradle">gradle</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="产物路径">
            <el-input v-model="form.artifact" placeholder="target/*.jar" />
          </el-form-item>
        </template>

        <template v-else-if="form.type === 'html'">
          <el-form-item label="发布目录">
            <el-input v-model="form.publishDir" placeholder="/var/www/html" />
          </el-form-item>
        </template>

        <el-form-item label="代码仓库" required>
          <el-input v-model="form.repository" placeholder="例如 git@code.team:web/app.git" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button v-if="active > 0" @click="active -= 1">上一步</el-button>
        <el-button v-if="active === 0" type="primary" @click="nextStep">下一步</el-button>
        <el-button v-else type="primary" :loading="submitting" @click="submitCreate">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editVisible" title="编辑应用" width="560px">
      <el-form :model="editForm" label-width="92px">
        <el-form-item label="应用名称" required>
          <el-input v-model="editForm.name" placeholder="请输入应用名称" />
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="editForm.owner" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="代码仓库">
          <el-input v-model="editForm.repository" placeholder="代码仓库地址" />
        </el-form-item>
        <el-form-item label="分支">
          <el-input v-model="editForm.branch" placeholder="例如 main" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editForm.status" class="w-full">
            <el-option v-for="s in statusOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editForm.description" type="textarea" :rows="3" placeholder="应用简介" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editSubmitting" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElEmpty, ElForm, ElFormItem, ElIcon, ElInput, ElLink, ElOption, ElRadio, ElRadioButton, ElRadioGroup, ElSelect, ElStep, ElSteps, ElTable, ElTableColumn, ElTag } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/link/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/radio/style/css'
import 'element-plus/es/components/radio-button/style/css'
import 'element-plus/es/components/radio-group/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/step/style/css'
import 'element-plus/es/components/steps/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  createApplicationApi,
  deleteApplicationApi,
  listApplicationsApi,
  listSystemsApi,
  updateApplicationApi,
  type AppType,
  type ApplicationItem,
  type SystemItem,
} from '@/api/devops'

const route = useRoute()
const router = useRouter()

const statusOptions = ['规划中', '运行中', '维护中', '已下线']
const pythonVersions = ['3.9', '3.10', '3.11', '3.12']
const nodeVersions = ['16.x', '18.x', '20.x']
const jdkVersions = ['8', '11', '17', '21']

const loading = ref(false)
const items = ref<ApplicationItem[]>([])
const total = ref(0)
const rawTypeStats = ref<Record<string, number>>({})
const typeFilter = ref('all')
const keyword = ref('')

const systemIdFilter = typeof route.query.systemId === 'string' ? route.query.systemId : ''

const visibleItems = computed(() =>
  systemIdFilter ? items.value.filter((item) => item.systemId === systemIdFilter) : items.value,
)

const typeStats = computed(() => [
  { key: 'python', label: 'Python', value: rawTypeStats.value.python ?? 0 },
  { key: 'node', label: 'Node', value: rawTypeStats.value.node ?? 0 },
  { key: 'java', label: 'Java', value: rawTypeStats.value.java ?? 0 },
  { key: 'html', label: 'HTML', value: rawTypeStats.value.html ?? 0 },
])

function statusTagType(status: string): 'success' | 'warning' | 'info' | 'danger' {
  if (status === '运行中') return 'success'
  if (status === '维护中') return 'warning'
  if (status === '已下线') return 'danger'
  return 'info'
}

async function load() {
  loading.value = true
  try {
    const data = await listApplicationsApi({
      keyword: keyword.value || undefined,
      type: typeFilter.value === 'all' ? undefined : typeFilter.value,
    })
    items.value = data.items
    total.value = data.total
    rawTypeStats.value = data.typeStats ?? {}
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function goDetail(id: string) {
  router.push(`/dashboard/applications/${id}`)
}

const systemOptions = ref<SystemItem[]>([])

async function loadSystems() {
  try {
    const data = await listSystemsApi({ scope: 'all' })
    systemOptions.value = data.items
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

interface AppForm {
  name: string
  systemId: string
  owner: string
  description: string
  type: AppType
  repository: string
  pythonVersion: string
  packageManager: string
  startCommand: string
  nodeVersion: string
  buildCommand: string
  outputDir: string
  jdkVersion: string
  buildTool: string
  artifact: string
  publishDir: string
}

function createEmptyAppForm(): AppForm {
  return {
    name: '',
    systemId: '',
    owner: '',
    description: '',
    type: 'python',
    repository: '',
    pythonVersion: '3.11',
    packageManager: 'pip',
    startCommand: 'uvicorn app.main:app --port 8080',
    nodeVersion: '18.x',
    buildCommand: 'npm run build',
    outputDir: 'dist',
    jdkVersion: '17',
    buildTool: 'maven',
    artifact: 'target/*.jar',
    publishDir: '/var/www/html',
  }
}

const createVisible = ref(false)
const active = ref(0)
const submitting = ref(false)
const form = reactive<AppForm>(createEmptyAppForm())

function openCreate() {
  active.value = 0
  Object.assign(form, createEmptyAppForm())
  createVisible.value = true
}

function resetCreate() {
  active.value = 0
  Object.assign(form, createEmptyAppForm())
}

function nextStep() {
  if (!form.name.trim()) {
    ElMessage.warning('请输入应用名称')
    return
  }
  active.value = 1
}

function buildFormValues(): Record<string, unknown> {
  switch (form.type) {
    case 'python':
      return {
        pythonVersion: form.pythonVersion,
        packageManager: form.packageManager,
        startCommand: form.startCommand,
      }
    case 'node':
      return {
        nodeVersion: form.nodeVersion,
        packageManager: form.packageManager,
        buildCommand: form.buildCommand,
        outputDir: form.outputDir,
      }
    case 'java':
      return { jdkVersion: form.jdkVersion, buildTool: form.buildTool, artifact: form.artifact }
    case 'html':
      return { publishDir: form.publishDir }
    default:
      return {}
  }
}

async function submitCreate() {
  if (!form.repository.trim()) {
    ElMessage.warning('请输入代码仓库')
    return
  }
  submitting.value = true
  try {
    await createApplicationApi({
      name: form.name.trim(),
      systemId: form.systemId || undefined,
      owner: form.owner.trim(),
      description: form.description,
      type: form.type,
      repository: form.repository.trim(),
      formValues: buildFormValues(),
    })
    ElMessage.success('登记成功')
    createVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

interface AppEditForm {
  name: string
  owner: string
  repository: string
  branch: string
  status: string
  description: string
}

const editVisible = ref(false)
const editSubmitting = ref(false)
const editingId = ref('')
const editForm = reactive<AppEditForm>({
  name: '',
  owner: '',
  repository: '',
  branch: '',
  status: '运行中',
  description: '',
})

function openEdit(row: ApplicationItem) {
  editingId.value = row.id
  Object.assign(editForm, {
    name: row.name,
    owner: row.owner,
    repository: row.repository,
    branch: row.branch,
    status: row.status,
    description: row.description ?? '',
  })
  editVisible.value = true
}

async function submitEdit() {
  if (!editForm.name.trim()) {
    ElMessage.warning('请输入应用名称')
    return
  }
  editSubmitting.value = true
  try {
    await updateApplicationApi(editingId.value, {
      name: editForm.name.trim(),
      owner: editForm.owner.trim(),
      repository: editForm.repository.trim(),
      branch: editForm.branch.trim(),
      status: editForm.status,
      description: editForm.description,
    })
    ElMessage.success('更新成功')
    editVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    editSubmitting.value = false
  }
}

async function remove(row: ApplicationItem) {
  try {
    await ElMessageBox.confirm(`确定删除应用「${row.name}」吗？`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteApplicationApi(row.id)
    ElMessage.success('删除成功')
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

onMounted(() => {
  load()
  loadSystems()
})
</script>

<style scoped>
.w-full {
  width: 100%;
}
.app-search {
  width: 260px;
}
.app-stat-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
.create-steps {
  margin-bottom: 20px;
}
.app-table-card {
  overflow: hidden;
}
@media (max-width: 1180px) {
  .app-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 720px) {
  .app-stat-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .app-search {
    width: 100%;
  }
}
</style>
