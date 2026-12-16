<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <div class="eyebrow">组织与治理 / 配置管理</div>
        <h1>配置管理</h1>
        <p>管理应用创建表单与流水线参数的配置项，通过表单模板配置器统一维护字段与规则。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" @click="openCreate">新建配置</el-button>
      </div>
    </div>

    <div class="dv-card guide-card">
      <div class="guide-copy">
        <div class="dv-section-title">表单模板配置器</div>
        <p class="dv-muted">
          应用创建表单 / 流水线参数 均可通过表单模板配置器自定义：拖拽字段、设置校验规则与数据来源，发布后即刻生效。
        </p>
      </div>
      <el-button type="primary" @click="openDesigner">打开表单模板配置器</el-button>
    </div>

    <div class="dv-toolbar">
      <div class="dv-filters">
        <el-input
          v-model="keyword"
          placeholder="搜索配置名称"
          clearable
          class="filter-keyword"
          @change="loadConfigs"
          @keyup.enter="loadConfigs"
        />
        <el-button type="primary" @click="loadConfigs">查询</el-button>
      </div>
      <span class="dv-caption">共 {{ total }} 项配置</span>
    </div>

    <div class="dv-card pad-0">
      <el-table v-loading="loading" :data="configs">
        <el-table-column prop="name" label="配置名称" min-width="160" />
        <el-table-column prop="scope" label="作用范围" width="120" />
        <el-table-column label="关联模板" width="170">
          <template #default="{ row }">
            <span class="dv-mono">{{ row.templateKey }}</span>
          </template>
        </el-table-column>
        <el-table-column label="版本" width="90">
          <template #default="{ row }">v{{ row.version }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag size="small" effect="light" :type="statusType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="owner" label="负责人" width="120" />
        <el-table-column prop="updatedAt" label="更新时间" width="170" />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无配置" :image-size="70" />
        </template>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="配置名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入配置名称" />
        </el-form-item>
        <el-form-item label="作用范围" prop="scope">
          <el-select v-model="form.scope" placeholder="请选择作用范围" style="width: 100%">
            <el-option v-for="item in scopeOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联模板" prop="templateKey">
          <el-select v-model="form.templateKey" placeholder="请选择关联模板" style="width: 100%">
            <el-option v-for="item in templateOptions" :key="item.key" :label="item.label" :value="item.key" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人" prop="owner">
          <el-input v-model="form.owner" placeholder="请输入负责人" />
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
import { ElButton, ElDialog, ElEmpty, ElForm, ElFormItem, ElInput, ElOption, ElSelect, ElTable, ElTableColumn, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import {
  createConfigApi,
  deleteConfigApi,
  listConfigsApi,
  updateConfigApi,
  type ConfigItem,
} from '@/api/devops'

const router = useRouter()

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const configs = ref<ConfigItem[]>([])
const total = ref(0)
const keyword = ref('')

const scopeOptions = ['全局', '应用管理', '流水线管理', '系统']
const templateOptions = [
  { key: 'tpl-app-python', label: 'tpl-app-python（Python 应用）' },
  { key: 'tpl-app-node', label: 'tpl-app-node（Node 应用）' },
  { key: 'tpl-app-java', label: 'tpl-app-java（Java 应用）' },
  { key: 'tpl-pipe-node', label: 'tpl-pipe-node（Node 流水线）' },
  { key: 'tpl-pipe-python', label: 'tpl-pipe-python（Python 流水线）' },
  { key: 'tpl-pipe-java', label: 'tpl-pipe-java（Java 流水线）' },
]

const formRef = ref<FormInstance>()
const form = reactive({
  id: '',
  name: '',
  scope: '全局',
  templateKey: '',
  owner: '',
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入配置名称', trigger: 'blur' }],
  scope: [{ required: true, message: '请选择作用范围', trigger: 'change' }],
  templateKey: [{ required: true, message: '请选择关联模板', trigger: 'change' }],
}

const dialogTitle = computed(() => (form.id ? '编辑配置' : '新建配置'))

function statusType(status: string): 'success' | 'info' {
  return status === '启用' || status === '已发布' || status === 'enabled' || status === 'published'
    ? 'success'
    : 'info'
}

async function loadConfigs() {
  loading.value = true
  try {
    const data = await listConfigsApi({ keyword: keyword.value || undefined })
    configs.value = data.items
    total.value = data.total
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  form.id = ''
  form.name = ''
  form.scope = '全局'
  form.templateKey = ''
  form.owner = ''
}

function openCreate() {
  resetForm()
  dialogVisible.value = true
}

function openEdit(row: ConfigItem) {
  form.id = row.id
  form.name = row.name
  form.scope = row.scope
  form.templateKey = row.templateKey
  form.owner = row.owner
  dialogVisible.value = true
}

async function submitForm() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  submitting.value = true
  try {
    const payload = {
      name: form.name,
      scope: form.scope,
      templateKey: form.templateKey,
      owner: form.owner,
    }
    if (form.id) {
      await updateConfigApi(form.id, payload)
      ElMessage.success('配置已更新')
    } else {
      await createConfigApi(payload)
      ElMessage.success('配置已创建')
    }
    dialogVisible.value = false
    await loadConfigs()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

function handleDelete(row: ConfigItem) {
  ElMessageBox.confirm(`确定删除配置「${row.name}」吗？`, '删除确认', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
    .then(async () => {
      try {
        await deleteConfigApi(row.id)
        ElMessage.success('配置已删除')
        await loadConfigs()
      } catch (err) {
        ElMessage.error(err instanceof Error ? err.message : '请求失败')
      }
    })
    .catch(() => {})
}

function openDesigner() {
  router.push('/dashboard/settings/form-designer')
}

onMounted(loadConfigs)
</script>

<style scoped>
.guide-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  background: linear-gradient(90deg, #f4f7ff 0%, #fff 60%);
  border-color: var(--dv-brand-line);
}
.guide-copy p {
  max-width: 720px;
  font-size: 12px;
}
.filter-keyword {
  width: 220px;
}
</style>
