<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>任务管理</h1>
        <p>维护定时任务与执行计划，按 Cron 调度执行流水线或脚本，并跟踪运行状态。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" @click="openCreate">新建任务</el-button>
      </div>
    </div>

    <div class="dv-stat-grid">
      <div class="dv-stat">
        <div class="label">任务总数</div>
        <div class="value">{{ tasks.length }}<small>个</small></div>
        <div class="caption">全部定时任务</div>
      </div>
      <div class="dv-stat">
        <div class="label">已启用</div>
        <div class="value">{{ enabledCount }}<small>个</small></div>
        <div class="caption">正在调度执行</div>
      </div>
      <div class="dv-stat">
        <div class="label">已暂停</div>
        <div class="value">{{ pausedCount }}<small>个</small></div>
        <div class="caption">已停止调度</div>
      </div>
      <div class="dv-stat">
        <div class="label">今日将执行</div>
        <div class="value">{{ todayCount }}<small>个</small></div>
        <div class="caption">今日有执行计划</div>
      </div>
    </div>

    <div class="dv-card pad-0">
      <el-table v-loading="loading" :data="tasks" style="width: 100%">
        <el-table-column prop="name" label="任务名称" min-width="150" show-overflow-tooltip />
        <el-table-column label="执行计划" min-width="150">
          <template #default="{ row }">
            <div>{{ row.cronText }}</div>
            <div class="dv-mono dv-muted">{{ row.cron }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="action" label="执行动作" width="110" />
        <el-table-column prop="target" label="执行目标" min-width="130" show-overflow-tooltip />
        <el-table-column prop="owner" label="负责人" width="90" />
        <el-table-column prop="lastRunAt" label="上次执行" min-width="140" />
        <el-table-column prop="nextRunAt" label="下次执行" min-width="140" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              active-value="已启用"
              inactive-value="已暂停"
              @change="toggleStatus(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无任务" :image-size="80" />
        </template>
      </el-table>
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑任务' : '新建任务'" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="96px">
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入任务名称" />
        </el-form-item>
        <el-form-item label="Cron 预设">
          <el-select v-model="presetLabel" placeholder="选择预设" style="width: 100%" @change="applyPreset">
            <el-option v-for="preset in presets" :key="preset.label" :label="preset.label" :value="preset.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="Cron 表达式" prop="cron">
          <el-input v-model="form.cron" placeholder="0 7 * * *" />
        </el-form-item>
        <el-form-item label="计划描述" prop="cronText">
          <el-input v-model="form.cronText" placeholder="每天 07:00" />
        </el-form-item>
        <el-form-item label="执行动作" prop="action">
          <el-select v-model="form.action" style="width: 100%">
            <el-option label="执行流水线" value="执行流水线" />
            <el-option label="脚本" value="脚本" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行目标" prop="target">
          <el-input v-model="form.target" placeholder="请输入执行目标" />
        </el-form-item>
        <el-form-item label="负责人" prop="owner">
          <el-input v-model="form.owner" placeholder="请输入负责人" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElEmpty, ElForm, ElFormItem, ElInput, ElOption, ElSelect, ElSwitch, ElTable, ElTableColumn } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/switch/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createTaskApi, deleteTaskApi, listTasksApi, updateTaskApi, type TaskItem } from '@/api/devops'

const presets = [
  { label: '每天 07:00', cron: '0 7 * * *', cronText: '每天 07:00' },
  { label: '每周六 06:00', cron: '0 6 * * 6', cronText: '每周六 06:00' },
  { label: '每周日 02:00', cron: '0 2 * * 0', cronText: '每周日 02:00' },
  { label: '每天 03:00', cron: '0 3 * * *', cronText: '每天 03:00' },
  { label: '自定义', cron: '', cronText: '' },
]

const today = new Date().toISOString().slice(0, 10)

const tasks = ref<TaskItem[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const submitting = ref(false)
const editingId = ref<string | null>(null)
const formRef = ref()
const presetLabel = ref('')

const form = reactive({
  name: '',
  cron: '',
  cronText: '',
  action: '执行流水线',
  target: '',
  owner: '',
})

const rules = {
  name: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  cron: [{ required: true, message: '请输入 Cron 表达式', trigger: 'blur' }],
}

const enabledCount = computed(() => tasks.value.filter((item) => item.status === '已启用').length)
const pausedCount = computed(() => tasks.value.filter((item) => item.status === '已暂停').length)
const todayCount = computed(
  () => tasks.value.filter((item) => item.nextRunAt.includes(today) || item.lastRunAt.includes(today)).length,
)

async function load() {
  loading.value = true
  try {
    const res = await listTasksApi()
    tasks.value = res.items
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function applyPreset(label: string) {
  const preset = presets.find((item) => item.label === label)
  if (!preset || preset.label === '自定义') return
  form.cron = preset.cron
  form.cronText = preset.cronText
}

async function toggleStatus(row: TaskItem) {
  try {
    await updateTaskApi(row.id, { status: row.status })
    ElMessage.success(row.status === '已启用' ? '任务已启用' : '任务已暂停')
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
    await load()
  }
}

function openCreate() {
  editingId.value = null
  form.name = ''
  form.cron = ''
  form.cronText = ''
  form.action = '执行流水线'
  form.target = ''
  form.owner = ''
  presetLabel.value = ''
  dialogVisible.value = true
}

function openEdit(row: TaskItem) {
  editingId.value = row.id
  form.name = row.name
  form.cron = row.cron
  form.cronText = row.cronText
  form.action = row.action
  form.target = row.target
  form.owner = row.owner
  presetLabel.value = presets.find((item) => item.cron === row.cron)?.label ?? '自定义'
  dialogVisible.value = true
}

async function submit() {
  if (formRef.value) {
    try {
      await formRef.value.validate()
    } catch {
      return
    }
  }
  submitting.value = true
  try {
    const payload = {
      name: form.name,
      cron: form.cron,
      cronText: form.cronText,
      action: form.action,
      target: form.target,
      owner: form.owner,
    }
    if (editingId.value) {
      await updateTaskApi(editingId.value, payload)
      ElMessage.success('任务已更新')
    } else {
      await createTaskApi({ ...payload, status: '已启用' })
      ElMessage.success('任务已创建')
    }
    dialogVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

async function remove(row: TaskItem) {
  try {
    await ElMessageBox.confirm(`确定删除任务「${row.name}」吗？`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await deleteTaskApi(row.id)
    ElMessage.success('任务已删除')
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

onMounted(() => {
  load()
})
</script>
