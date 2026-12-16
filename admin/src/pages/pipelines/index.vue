<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>流水线管理</h1>
        <p>按应用和环境管理构建、测试、部署流程，并查看最近一次执行状态。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" :icon="Plus" @click="openCreate">新建流水线</el-button>
      </div>
    </div>

    <div class="dv-stat-grid">
      <div class="dv-stat">
        <div class="label">流水线总数</div>
        <div class="value">{{ stats.total }}</div>
        <div class="caption">当前筛选范围</div>
      </div>
      <div class="dv-stat">
        <div class="label">运行中</div>
        <div class="value">{{ stats.running }}</div>
        <div class="caption">正在执行</div>
      </div>
      <div class="dv-stat">
        <div class="label">失败</div>
        <div class="value">{{ stats.failed }}</div>
        <div class="caption">需尽快处理</div>
      </div>
      <div class="dv-stat">
        <div class="label">待运行</div>
        <div class="value">{{ stats.pending }}</div>
        <div class="caption">尚未触发</div>
      </div>
    </div>

    <div class="dv-card">
      <div class="dv-toolbar">
        <div class="dv-filters">
          <el-select
            v-model="filters.application"
            placeholder="按应用筛选"
            clearable
            style="width: 200px"
            @change="fetchList"
          >
            <el-option v-for="app in applications" :key="app.id" :label="app.name" :value="app.name" />
          </el-select>
          <el-input
            v-model="filters.keyword"
            placeholder="搜索流水线名称"
            clearable
            style="width: 240px"
            @keyup.enter="fetchList"
            @clear="fetchList"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button @click="fetchList">查询</el-button>
        </div>
        <span class="dv-caption">共 {{ total }} 条流水线</span>
      </div>
    </div>

    <div class="dv-card pad-0">
      <el-table v-loading="loading" :data="items" style="width: 100%">
        <el-table-column label="流水线名称" min-width="200">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDetail(row)">{{ row.name }}</el-button>
          </template>
        </el-table-column>
        <el-table-column prop="application" label="所属应用" min-width="140" />
        <el-table-column label="环境" width="110">
          <template #default="{ row }">
            <el-tag effect="plain" size="small">{{ row.environment }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="分支" width="130">
          <template #default="{ row }">
            <span class="dv-mono">{{ row.branch }}</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="90">
          <template #default="{ row }">{{ typeLabel(row.type) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最近运行" min-width="230">
          <template #default="{ row }">
            <span v-if="row.lastRun" class="dv-muted">
              {{ row.lastRun.status }} · {{ row.lastRun.duration }} · {{ row.lastRun.startedAt }}
            </span>
            <span v-else class="dv-muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goDetail(row)">详情</el-button>
            <el-button link type="primary" @click="handleRun(row)">运行</el-button>
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑流水线' : '新建流水线'"
      width="520px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入流水线名称" />
        </el-form-item>
        <el-form-item label="所属应用" prop="applicationId">
          <el-select v-model="form.applicationId" placeholder="请选择所属应用" style="width: 100%">
            <el-option v-for="app in applications" :key="app.id" :label="app.name" :value="app.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="环境" prop="environment">
          <el-select v-model="form.environment" style="width: 100%">
            <el-option v-for="env in ENVIRONMENTS" :key="env" :label="env" :value="env" />
          </el-select>
        </el-form-item>
        <el-form-item label="分支" prop="branch">
          <el-input v-model="form.branch" placeholder="main" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="form.type" style="width: 100%">
            <el-option v-for="type in TYPES" :key="type" :label="typeLabel(type)" :value="type" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElForm, ElFormItem, ElIcon, ElInput, ElOption, ElSelect, ElTable, ElTableColumn, ElTag } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  createPipelineApi,
  deletePipelineApi,
  listApplicationsApi,
  listPipelinesApi,
  runPipelineApi,
  updatePipelineApi,
} from '@/api/devops'
import type { AppType, ApplicationItem, PipelineItem } from '@/api/devops'

type TagType = 'primary' | 'success' | 'warning' | 'info' | 'danger'

const router = useRouter()

const ENVIRONMENTS = ['测试环境', '预发环境', '生产环境']
const TYPES: AppType[] = ['node', 'python', 'java', 'html']
const TYPE_LABELS: Record<string, string> = { node: 'Node', python: 'Python', java: 'Java', html: 'HTML', php: 'PHP' }

const loading = ref(false)
const items = ref<PipelineItem[]>([])
const total = ref(0)
const applications = ref<ApplicationItem[]>([])
const filters = reactive({ keyword: '', application: '' })

const stats = computed(() => ({
  total: items.value.length,
  running: items.value.filter((item) => item.status === '运行中').length,
  failed: items.value.filter((item) => item.status === '失败').length,
  pending: items.value.filter((item) => item.status === '待运行').length,
}))

const typeLabel = (type: string) => TYPE_LABELS[type] ?? type

function statusTag(status: string): TagType {
  if (status === '运行中') return 'warning'
  if (status === '失败') return 'danger'
  return 'info'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await listPipelinesApi({
      keyword: filters.keyword || undefined,
      application: filters.application || undefined,
    })
    items.value = res.items
    total.value = res.total
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

async function fetchApplications() {
  try {
    const res = await listApplicationsApi({ keyword: '' })
    applications.value = res.items
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

function goDetail(row: PipelineItem) {
  router.push(`/dashboard/pipelines/${row.id}`)
}

async function handleRun(row: PipelineItem) {
  try {
    await runPipelineApi(row.id)
    ElMessage.success('流水线已触发')
    await fetchList()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

const dialogVisible = ref(false)
const formRef = ref<FormInstance>()
const editingId = ref<string | null>(null)
const submitting = ref(false)
const form = reactive({
  name: '',
  applicationId: '',
  environment: '测试环境',
  branch: 'main',
  type: 'node' as AppType,
})
const rules: FormRules = {
  name: [{ required: true, message: '请输入流水线名称', trigger: 'blur' }],
}

function resetForm() {
  form.name = ''
  form.applicationId = ''
  form.environment = '测试环境'
  form.branch = 'main'
  form.type = 'node'
}

function openCreate() {
  editingId.value = null
  resetForm()
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: PipelineItem) {
  editingId.value = row.id
  form.name = row.name
  form.applicationId = row.applicationId
  form.environment = row.environment
  form.branch = row.branch
  form.type = row.type
  dialogVisible.value = true
  formRef.value?.clearValidate()
}

async function submitForm() {
  const instance = formRef.value
  if (!instance) return
  const valid = await instance.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  const payload = {
    name: form.name,
    applicationId: form.applicationId,
    environment: form.environment,
    branch: form.branch,
    type: form.type,
  }
  try {
    if (editingId.value) {
      await updatePipelineApi(editingId.value, payload)
    } else {
      await createPipelineApi(payload)
    }
    ElMessage.success('已保存')
    dialogVisible.value = false
    await fetchList()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

async function handleDelete(row: PipelineItem) {
  try {
    await ElMessageBox.confirm(`确定删除流水线「${row.name}」吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await deletePipelineApi(row.id)
    ElMessage.success('已删除')
    await fetchList()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

onMounted(() => {
  fetchList()
  fetchApplications()
})
</script>

<style scoped>
.dv-head h1 { margin: 0; color: var(--dv-text-strong); font-size: 24px; font-weight: 680; letter-spacing: -.035em; }
.dv-head p { margin: 7px 0 0; color: var(--dv-muted); font-size: 12px; }
</style>
