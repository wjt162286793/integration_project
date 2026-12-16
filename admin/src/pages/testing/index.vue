<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>测试管理</h1>
        <p>按测试计划组织测试用例，跟踪执行状态与通过率，快速标记执行结果。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" :disabled="!selectedPlanId" @click="openCreate">新建用例</el-button>
      </div>
    </div>

    <div class="dv-stat-grid">
      <div class="dv-stat">
        <div class="label">测试计划数</div>
        <div class="value">{{ plans.length }}<small>个</small></div>
        <div class="caption">全部测试计划</div>
      </div>
      <div class="dv-stat">
        <div class="label">用例总数</div>
        <div class="value">{{ cases.length }}<small>条</small></div>
        <div class="caption">{{ currentPlan ? currentPlan.name : '未选择计划' }}</div>
      </div>
      <div class="dv-stat">
        <div class="label">通过数</div>
        <div class="value">{{ passCount }}<small>条</small></div>
        <div class="caption">执行通过</div>
      </div>
      <div class="dv-stat">
        <div class="label">失败数</div>
        <div class="value">{{ failCount }}<small>条</small></div>
        <div class="caption">需要修复</div>
      </div>
    </div>

    <div class="dv-card pad-0">
      <div v-loading="loading" class="dv-split">
        <div class="dv-split-panel">
          <div v-if="plans.length" class="plan-list">
            <div
              v-for="plan in plans"
              :key="plan.id"
              class="plan-item"
              :class="{ active: plan.id === selectedPlanId }"
              @click="selectPlan(plan.id)"
            >
              <div class="plan-name">{{ plan.name }}</div>
              <div class="plan-sub">{{ plan.iteration }} · {{ plan.application }}</div>
              <div class="plan-meta">
                <span>{{ plan.caseCount }} 条用例</span>
                <el-tag size="small" :type="statusTagType(plan.status)">{{ plan.status }}</el-tag>
              </div>
              <el-progress :percentage="plan.passRate" :stroke-width="6" :show-text="false" />
              <div class="plan-rate">通过率 {{ plan.passRate }}%</div>
            </div>
          </div>
          <el-empty v-else description="暂无测试计划" :image-size="70" />
        </div>

        <div class="dv-split-content">
          <template v-if="currentPlan">
            <div class="dv-toolbar">
              <div>
                <h2>{{ currentPlan.name }}</h2>
                <div class="dv-caption">{{ currentPlan.iteration }} · {{ currentPlan.application }} · 负责人 {{ currentPlan.owner }}</div>
              </div>
              <span class="dv-caption">共 {{ cases.length }} 条用例</span>
            </div>

            <el-empty v-if="!cases.length" description="该计划暂无用例" :image-size="80" />
            <el-table v-else :data="cases" style="width: 100%; margin-top: 14px">
              <el-table-column prop="title" label="标题" min-width="160" show-overflow-tooltip />
              <el-table-column label="优先级" width="86">
                <template #default="{ row }">
                  <el-tag size="small" :type="priorityTagType(row.priority)">{{ row.priority }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="precondition" label="前置条件" min-width="130" show-overflow-tooltip />
              <el-table-column prop="steps" label="步骤" min-width="160" show-overflow-tooltip />
              <el-table-column prop="expected" label="预期结果" min-width="140" show-overflow-tooltip />
              <el-table-column prop="executor" label="执行人" width="90" />
              <el-table-column label="状态" width="90">
                <template #default="{ row }">
                  <el-tag size="small" :type="statusTagType(row.status)">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="200" fixed="right">
                <template #default="{ row }">
                  <el-button link type="success" @click="markStatus(row, '通过')">标记通过</el-button>
                  <el-button link type="danger" @click="markStatus(row, '失败')">标记失败</el-button>
                  <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
                </template>
              </el-table-column>
            </el-table>
          </template>
          <el-empty v-else description="请选择左侧测试计划" :image-size="80" />
        </div>
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑用例' : '新建用例'" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
        <el-form-item label="所属计划" prop="planId">
          <el-select v-model="form.planId" placeholder="请选择测试计划" style="width: 100%">
            <el-option v-for="plan in plans" :key="plan.id" :label="plan.name" :value="plan.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="用例标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入用例标题" />
        </el-form-item>
        <el-form-item label="前置条件" prop="precondition">
          <el-input v-model="form.precondition" placeholder="可留空" />
        </el-form-item>
        <el-form-item label="操作步骤" prop="steps">
          <el-input v-model="form.steps" type="textarea" :rows="3" placeholder="请输入操作步骤" />
        </el-form-item>
        <el-form-item label="预期结果" prop="expected">
          <el-input v-model="form.expected" type="textarea" :rows="3" placeholder="请输入预期结果" />
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-select v-model="form.priority" style="width: 100%">
            <el-option label="高" value="高" />
            <el-option label="中" value="中" />
            <el-option label="低" value="低" />
          </el-select>
        </el-form-item>
        <el-form-item label="执行人" prop="executor">
          <el-input v-model="form.executor" placeholder="请输入执行人" />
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
import { ElButton, ElDialog, ElEmpty, ElForm, ElFormItem, ElInput, ElOption, ElProgress, ElSelect, ElTable, ElTableColumn, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/progress/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  createTestCaseApi,
  listTestCasesApi,
  listTestPlansApi,
  updateTestCaseApi,
  type TestCase,
  type TestPlan,
} from '@/api/devops'

type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

const plans = ref<TestPlan[]>([])
const cases = ref<TestCase[]>([])
const selectedPlanId = ref('')
const loading = ref(false)

const dialogVisible = ref(false)
const submitting = ref(false)
const editingId = ref<string | null>(null)
const formRef = ref()

const form = reactive({
  planId: '',
  title: '',
  precondition: '',
  steps: '',
  expected: '',
  priority: '中',
  executor: '',
})

const rules = {
  planId: [{ required: true, message: '请选择所属计划', trigger: 'change' }],
  title: [{ required: true, message: '请输入用例标题', trigger: 'blur' }],
}

const currentPlan = computed(() => plans.value.find((item) => item.id === selectedPlanId.value))
const passCount = computed(() => cases.value.filter((item) => item.status === '通过').length)
const failCount = computed(() => cases.value.filter((item) => item.status === '失败').length)

function statusTagType(status: string): TagType {
  if (status === '通过' || status === '已完成') return 'success'
  if (status === '失败') return 'danger'
  if (status === '阻塞' || status === '进行中' || status === '执行中') return 'warning'
  return 'info'
}

function priorityTagType(priority: string): TagType {
  if (priority === '高') return 'danger'
  if (priority === '中') return 'warning'
  return 'info'
}

async function loadPlans() {
  loading.value = true
  try {
    const res = await listTestPlansApi()
    plans.value = res.items
    if (res.items.length && !selectedPlanId.value) {
      selectPlan(res.items[0].id)
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

async function loadCases(planId: string) {
  loading.value = true
  try {
    const res = await listTestCasesApi(planId)
    cases.value = res.items
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function selectPlan(planId: string) {
  selectedPlanId.value = planId
  loadCases(planId)
}

async function markStatus(row: TestCase, status: '通过' | '失败') {
  try {
    await updateTestCaseApi(row.id, { status })
    ElMessage.success('已更新用例状态')
    await loadCases(row.planId)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

function resetForm() {
  form.planId = selectedPlanId.value
  form.title = ''
  form.precondition = ''
  form.steps = ''
  form.expected = ''
  form.priority = '中'
  form.executor = ''
}

function openCreate() {
  editingId.value = null
  resetForm()
  dialogVisible.value = true
}

function openEdit(row: TestCase) {
  editingId.value = row.id
  form.planId = row.planId
  form.title = row.title
  form.precondition = row.precondition
  form.steps = row.steps
  form.expected = row.expected
  form.priority = row.priority
  form.executor = row.executor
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
      planId: form.planId,
      title: form.title,
      precondition: form.precondition,
      steps: form.steps,
      expected: form.expected,
      priority: form.priority,
      executor: form.executor,
    }
    if (editingId.value) {
      await updateTestCaseApi(editingId.value, payload)
      ElMessage.success('用例已更新')
    } else {
      await createTestCaseApi(payload)
      ElMessage.success('用例已创建')
    }
    dialogVisible.value = false
    selectedPlanId.value = form.planId
    await loadCases(form.planId)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadPlans()
})
</script>

<style scoped>
.plan-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.plan-item {
  padding: 10px 11px;
  border: 1px solid var(--dv-border);
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.plan-item:hover {
  border-color: var(--dv-brand-line);
}

.plan-item.active {
  border-color: var(--dv-brand);
  background: var(--dv-brand-soft);
}

.plan-item .plan-name {
  color: var(--dv-text-strong);
  font-size: 12px;
  font-weight: 600;
}

.plan-item .plan-sub {
  margin-top: 4px;
  color: var(--dv-muted-2);
  font-size: 11px;
}

.plan-item .plan-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 6px;
  color: var(--dv-muted);
  font-size: 11px;
}

.plan-item .plan-rate {
  margin-top: 4px;
  color: var(--dv-muted-2);
  font-size: 10px;
}
</style>
