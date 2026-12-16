<template>
  <section v-loading="loading" class="dv-page">
    <div class="dv-head">
      <div>
        <h1>迭代管理</h1>
        <p>围绕部门和周期组织迭代，集中跟踪负责人、任务进度与交付目标。</p>
      </div>
      <div class="dv-head-actions">
        <el-select v-model="selectedId" placeholder="选择迭代" style="width: 200px">
          <el-option v-for="item in iterations" :key="item.id" :label="item.name" :value="item.id" />
        </el-select>
        <el-button @click="openIterationDialog">新建迭代</el-button>
        <el-button type="primary" :icon="Plus" :disabled="!currentIteration" @click="openCardDialog">新增需求</el-button>
      </div>
    </div>

    <div v-if="currentIteration" class="dv-card">
      <div class="dv-card-head">
        <div>
          <h2>{{ currentIteration.name }}</h2>
          <p>
            周期 {{ currentIteration.cycle }} · 所属部门 {{ currentIteration.department }} · 负责人
            {{ currentIteration.owner }}
          </p>
        </div>
        <span class="dv-muted">{{ currentIteration.startDate }} ~ {{ currentIteration.endDate }}</span>
      </div>
      <div class="progress-row">
        <el-progress :percentage="progress.percent" :stroke-width="8" />
        <span class="dv-caption">已完成 {{ progress.done }} / {{ progress.total }}</span>
      </div>
    </div>

    <div class="dv-card">
      <div v-if="!currentIteration">
        <el-empty description="暂无迭代，请先新建或选择一个迭代" />
      </div>
      <div
        v-else
        class="dv-kanban"
        :style="{ gridTemplateColumns: 'repeat(' + columns.length + ', minmax(0, 1fr))' }"
      >
        <div
          v-for="col in columns"
          :key="col"
          class="dv-kanban-col"
          :class="{ 'drop-active': dragOverStatus === col }"
          @dragover.prevent="dragOverStatus = col"
          @dragleave="onDragLeave(col)"
          @drop="onDrop(col)"
        >
          <div class="dv-kanban-col-head">
            <span>{{ col }}</span>
            <i>{{ groupedCards[col]?.length ?? 0 }}</i>
          </div>
          <div
            v-for="card in groupedCards[col]"
            :key="card.id"
            class="dv-kanban-card"
            :class="{ dragging: draggingCardId === card.id }"
            draggable="true"
            @dragstart="onDragStart(card, $event)"
            @dragend="onDragEnd"
            @click="openCard(card)"
          >
            <div class="kc-title">{{ card.title }}</div>
            <div class="kc-row">
              <span class="dv-mono">{{ card.requirementId }}</span>
              <el-tag :type="priorityTag(card.priority)" size="small" effect="plain">{{ card.priority }}</el-tag>
            </div>
            <div class="kc-meta">
              <span>{{ card.assignee || '未指派' }}</span>
              <span>{{ card.dueDate }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <el-dialog v-model="iterationDialog" title="新建迭代" width="520px" :close-on-click-modal="false">
      <el-form ref="iterationFormRef" :model="iterationForm" :rules="iterationRules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="iterationForm.name" placeholder="请输入迭代名称" />
        </el-form-item>
        <el-form-item label="周期" prop="cycle">
          <el-input v-model="iterationForm.cycle" placeholder="如 2026-12" />
        </el-form-item>
        <el-form-item label="所属部门" prop="department">
          <el-select v-model="iterationForm.department" style="width: 100%">
            <el-option v-for="dept in DEPARTMENTS" :key="dept" :label="dept" :value="dept" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人" prop="owner">
          <el-input v-model="iterationForm.owner" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="开始日期" prop="startDate">
          <el-date-picker
            v-model="iterationForm.startDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="结束日期" prop="endDate">
          <el-date-picker
            v-model="iterationForm.endDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择结束日期"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="iterationDialog = false">取消</el-button>
        <el-button type="primary" :loading="iterationSubmitting" @click="submitIteration">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="cardDialog" title="新增需求" width="560px" :close-on-click-modal="false">
      <el-form ref="cardFormRef" :model="cardForm" :rules="cardRules" label-width="90px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="cardForm.title" placeholder="请输入需求标题" />
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-select v-model="cardForm.priority" style="width: 100%">
            <el-option v-for="p in PRIORITIES" :key="p" :label="p" :value="p" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人" prop="assignee">
          <el-input v-model="cardForm.assignee" placeholder="请输入负责人" />
        </el-form-item>
        <el-form-item label="开始日期" prop="startDate">
          <el-date-picker
            v-model="cardForm.startDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="截止日期" prop="dueDate">
          <el-date-picker
            v-model="cardForm.dueDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择截止日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="cardForm.description" type="textarea" :rows="3" placeholder="请输入需求描述" />
        </el-form-item>
        <el-form-item label="标签" prop="tags">
          <el-input v-model="cardForm.tags" placeholder="多个标签用英文逗号分隔" />
        </el-form-item>
        <el-form-item label="需求ID前缀" prop="prefix">
          <el-input v-model="cardForm.prefix" placeholder="OPS" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cardDialog = false">取消</el-button>
        <el-button type="primary" :loading="cardSubmitting" @click="submitCard">确定</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="drawerVisible" title="需求详情" size="420px">
      <el-form :model="editForm" label-width="80px">
        <el-form-item label="标题">
          <el-input v-model="editForm.title" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editForm.status" style="width: 100%">
            <el-option v-for="col in columns" :key="col" :label="col" :value="col" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="editForm.priority" style="width: 100%">
            <el-option v-for="p in PRIORITIES" :key="p" :label="p" :value="p" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="editForm.assignee" />
        </el-form-item>
        <el-form-item label="开始日期">
          <el-date-picker
            v-model="editForm.startDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="截止日期">
          <el-date-picker
            v-model="editForm.dueDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择截止日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editForm.description" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="drawerVisible = false">取消</el-button>
        <el-button type="primary" :loading="cardSaving" @click="saveCard">保存</el-button>
      </template>
    </el-drawer>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDatePicker, ElDialog, ElDrawer, ElEmpty, ElForm, ElFormItem, ElInput, ElOption, ElProgress, ElSelect, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/date-picker/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/drawer/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/progress/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  createIterationApi,
  createIterationCardApi,
  listIterationsApi,
  updateIterationCardApi,
} from '@/api/devops'
import type { CardItem, IterationItem } from '@/api/devops'

type TagType = 'primary' | 'success' | 'warning' | 'info' | 'danger'

const DEPARTMENTS = ['研发中心', '测试中心', '运维中心']
const PRIORITIES = ['高', '中', '低', '紧急']
const STATUS_ORDER = ['待开发', '进行中', '自测中', '待审查', '待测试', '待上线', '已完成', '发布上线']
const DEFAULT_COLUMNS = ['待开发', '自测中', '待审查', '待测试', '待上线', '已完成', '发布上线']

const loading = ref(false)
const iterations = ref<IterationItem[]>([])
const selectedId = ref('')

const draggingCardId = ref('')
const dragOverStatus = ref('')

const currentIteration = computed(() => iterations.value.find((item) => item.id === selectedId.value) ?? null)

const columns = computed<string[]>(() => {
  const cards = currentIteration.value?.cards ?? []
  if (!cards.length) return DEFAULT_COLUMNS
  const present = new Set(cards.map((card) => card.status))
  const ordered = STATUS_ORDER.filter((status) => present.has(status))
  const extra = [...present].filter((status) => !STATUS_ORDER.includes(status))
  return [...ordered, ...extra]
})

const groupedCards = computed<Record<string, CardItem[]>>(() => {
  const map: Record<string, CardItem[]> = {}
  for (const col of columns.value) map[col] = []
  for (const card of currentIteration.value?.cards ?? []) {
    if (!map[card.status]) map[card.status] = []
    map[card.status].push(card)
  }
  return map
})

const progress = computed(() => {
  const cards = currentIteration.value?.cards ?? []
  const done = cards.filter((card) => card.status === '已完成' || card.status === '发布上线').length
  const total = cards.length
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 }
})

function priorityTag(priority: string): TagType {
  if (priority === '紧急') return 'danger'
  if (priority === '高') return 'warning'
  if (priority === '中') return 'primary'
  return 'info'
}

async function fetchIterations() {
  loading.value = true
  try {
    const res = await listIterationsApi()
    iterations.value = res.items
    if (selectedId.value && !res.items.some((item) => item.id === selectedId.value)) {
      selectedId.value = ''
    }
    if (!selectedId.value && res.items.length) {
      selectedId.value = res.items[0].id
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function onDragStart(card: CardItem, event: DragEvent) {
  draggingCardId.value = card.id
  event.dataTransfer?.setData('text/plain', card.id)
}

function onDragEnd() {
  draggingCardId.value = ''
  dragOverStatus.value = ''
}

function onDragLeave(col: string) {
  if (dragOverStatus.value === col) dragOverStatus.value = ''
}

async function onDrop(col: string) {
  dragOverStatus.value = ''
  const cardId = draggingCardId.value
  draggingCardId.value = ''
  if (!cardId || !currentIteration.value) return
  const card = currentIteration.value.cards.find((item) => item.id === cardId)
  if (!card || card.status === col) return
  const previous = card.status
  card.status = col
  try {
    await updateIterationCardApi(currentIteration.value.id, card.id, { status: col })
  } catch (err) {
    card.status = previous
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

const iterationDialog = ref(false)
const iterationFormRef = ref<FormInstance>()
const iterationSubmitting = ref(false)
const iterationForm = reactive({ name: '', cycle: '', department: '研发中心', owner: '', startDate: '', endDate: '' })
const iterationRules: FormRules = { name: [{ required: true, message: '请输入迭代名称', trigger: 'blur' }] }

function openIterationDialog() {
  iterationForm.name = ''
  iterationForm.cycle = ''
  iterationForm.department = '研发中心'
  iterationForm.owner = ''
  iterationForm.startDate = ''
  iterationForm.endDate = ''
  iterationDialog.value = true
  iterationFormRef.value?.clearValidate()
}

async function submitIteration() {
  const instance = iterationFormRef.value
  if (!instance) return
  const valid = await instance.validate().catch(() => false)
  if (!valid) return
  iterationSubmitting.value = true
  try {
    const created = await createIterationApi({ ...iterationForm })
    ElMessage.success('迭代已创建')
    iterationDialog.value = false
    selectedId.value = created.id
    await fetchIterations()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    iterationSubmitting.value = false
  }
}

const cardDialog = ref(false)
const cardFormRef = ref<FormInstance>()
const cardSubmitting = ref(false)
const cardForm = reactive({
  title: '',
  priority: '中',
  assignee: '',
  startDate: '',
  dueDate: '',
  description: '',
  tags: '',
  prefix: 'OPS',
})
const cardRules: FormRules = { title: [{ required: true, message: '请输入需求标题', trigger: 'blur' }] }

function openCardDialog() {
  if (!currentIteration.value) return
  cardForm.title = ''
  cardForm.priority = '中'
  cardForm.assignee = ''
  cardForm.startDate = ''
  cardForm.dueDate = ''
  cardForm.description = ''
  cardForm.tags = ''
  cardForm.prefix = 'OPS'
  cardDialog.value = true
  cardFormRef.value?.clearValidate()
}

async function submitCard() {
  const iteration = currentIteration.value
  if (!iteration) return
  const instance = cardFormRef.value
  if (!instance) return
  const valid = await instance.validate().catch(() => false)
  if (!valid) return
  cardSubmitting.value = true
  try {
    await createIterationCardApi(iteration.id, {
      title: cardForm.title,
      priority: cardForm.priority,
      assignee: cardForm.assignee,
      startDate: cardForm.startDate,
      dueDate: cardForm.dueDate,
      description: cardForm.description,
      tags: cardForm.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
      prefix: cardForm.prefix,
    })
    ElMessage.success('需求已创建')
    cardDialog.value = false
    await fetchIterations()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    cardSubmitting.value = false
  }
}

const drawerVisible = ref(false)
const editingCard = ref<CardItem | null>(null)
const cardSaving = ref(false)
const editForm = reactive({
  title: '',
  status: '',
  priority: '',
  assignee: '',
  startDate: '',
  dueDate: '',
  description: '',
})

function openCard(card: CardItem) {
  editingCard.value = card
  editForm.title = card.title
  editForm.status = card.status
  editForm.priority = card.priority
  editForm.assignee = card.assignee
  editForm.startDate = card.startDate
  editForm.dueDate = card.dueDate
  editForm.description = card.description
  drawerVisible.value = true
}

async function saveCard() {
  const iteration = currentIteration.value
  const card = editingCard.value
  if (!iteration || !card) return
  cardSaving.value = true
  try {
    await updateIterationCardApi(iteration.id, card.id, { ...editForm })
    ElMessage.success('已保存')
    drawerVisible.value = false
    await fetchIterations()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    cardSaving.value = false
  }
}

onMounted(fetchIterations)
</script>

<style scoped>
.dv-head h1 { margin: 0; color: var(--dv-text-strong); font-size: 24px; font-weight: 680; letter-spacing: -.035em; }
.dv-head p { margin: 7px 0 0; color: var(--dv-muted); font-size: 12px; }
.progress-row { display: flex; align-items: center; gap: 14px; }
.progress-row .el-progress { flex: 1; }
.kc-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 7px; }
</style>
