<template>
  <section v-loading="loading" class="dv-page">
    <div>
      <router-link class="dv-back" to="/dashboard/pipelines">← 返回流水线列表</router-link>
      <div v-if="pipeline" class="dv-head">
        <div>
          <h1>{{ pipeline.name }}</h1>
          <p>所属应用 {{ pipeline.application }} · 环境 {{ pipeline.environment }}</p>
        </div>
        <div class="dv-head-actions">
          <el-tag :type="statusTag(pipeline.status)" effect="light">{{ pipeline.status }}</el-tag>
          <el-button type="primary" :icon="Promotion" :loading="running" @click="handleRun">立即运行</el-button>
        </div>
      </div>
    </div>

    <template v-if="pipeline">
      <div class="dv-card">
        <div class="dv-section-title">基本信息</div>
        <el-descriptions :column="3" border>
          <el-descriptions-item label="所属应用">{{ pipeline.application }}</el-descriptions-item>
          <el-descriptions-item label="环境">{{ pipeline.environment }}</el-descriptions-item>
          <el-descriptions-item label="分支">
            <span class="dv-mono">{{ pipeline.branch }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="类型">{{ typeLabel(pipeline.type) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ pipeline.updatedAt || '—' }}</el-descriptions-item>
        </el-descriptions>
      </div>

      <div class="dv-card">
        <div class="dv-card-head">
          <div>
            <h2>执行流程图</h2>
            <p>点击节点查看该阶段日志</p>
          </div>
          <span v-if="currentRun" class="dv-caption">{{ currentRun.trigger }} · {{ currentRun.startedAt }}</span>
        </div>
        <template v-if="currentRun && stages.length">
          <div class="dv-flow">
            <template v-for="(stage, index) in stages" :key="stage.name">
              <div
                class="dv-flow-node"
                :class="[stageClass(stage.status), { selected: stage.name === selectedStageName }]"
                @click="selectedStageName = stage.name"
              >
                <span class="fn-icon">{{ stageIcon(stage.status) }}</span>
                <span class="fn-title">{{ stage.name }}</span>
                <span class="fn-meta">{{ stage.duration }}</span>
              </div>
              <div v-if="index < stages.length - 1" class="dv-flow-arrow">→</div>
            </template>
          </div>
          <pre class="dv-log">{{ stageLogs }}</pre>
        </template>
        <el-empty v-else description="该流水线尚未执行" />
      </div>

      <div v-if="paramEntries.length" class="dv-card">
        <div class="dv-section-title">参数</div>
        <div class="dv-list">
          <div v-for="entry in paramEntries" :key="entry[0]" class="dv-list-row">
            <div class="dv-list-main">
              <strong>{{ entry[0] }}</strong>
              <span>{{ entry[1] }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="dv-card">
        <div class="dv-section-title">执行历史</div>
        <el-table :data="pipeline.runs" style="width: 100%">
          <el-table-column label="执行ID" min-width="130">
            <template #default="{ row }">
              <span class="dv-mono">{{ row.id }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="statusTag(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="trigger" label="触发方式" min-width="160" />
          <el-table-column prop="duration" label="耗时" width="120" />
          <el-table-column prop="startedAt" label="开始时间" min-width="170" />
          <el-table-column label="操作" width="90" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="viewRun(row)">查看</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDescriptions, ElDescriptionsItem, ElEmpty, ElTable, ElTableColumn, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/descriptions/style/css'
import 'element-plus/es/components/descriptions-item/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Promotion } from '@element-plus/icons-vue'
import { getPipelineApi, getPipelineRunApi, runPipelineApi } from '@/api/devops'
import type { PipelineDetail, PipelineRun, PipelineRunStage } from '@/api/devops'

type TagType = 'primary' | 'success' | 'warning' | 'info' | 'danger'
type FlowClass = 'done' | 'running' | 'failed' | 'waiting'

const TYPE_LABELS: Record<string, string> = { node: 'Node', python: 'Python', java: 'Java', html: 'HTML', php: 'PHP' }
const STAGE_CLASS: Record<string, FlowClass> = {
  成功: 'done',
  运行中: 'running',
  失败: 'failed',
  跳过: 'waiting',
  等待: 'waiting',
}

const route = useRoute()
const pipelineId = String(route.params.id)

const loading = ref(false)
const running = ref(false)
const pipeline = ref<PipelineDetail | null>(null)
const currentRun = ref<PipelineRun | null>(null)
const selectedStageName = ref('')

const stages = computed<PipelineRunStage[]>(() => currentRun.value?.stages ?? [])

const stageLogs = computed(() => {
  const stage = stages.value.find((item) => item.name === selectedStageName.value)
  return (stage?.logs ?? []).join('\n')
})

const paramEntries = computed<[string, string][]>(() =>
  Object.entries(pipeline.value?.params ?? {}).map(([key, value]) => [key, String(value)]),
)

const typeLabel = (type: string) => TYPE_LABELS[type] ?? type

function statusTag(status: string): TagType {
  if (status === '成功') return 'success'
  if (status === '失败') return 'danger'
  if (status === '运行中') return 'warning'
  return 'info'
}

function stageClass(status: string): FlowClass {
  return STAGE_CLASS[status] ?? 'waiting'
}

function stageIcon(status: string): string {
  if (status === '成功') return '✓'
  if (status === '失败') return '✕'
  if (status === '运行中') return '●'
  return '—'
}

function selectRun(run: PipelineRun) {
  currentRun.value = run
  selectedStageName.value = run.stages[0]?.name ?? ''
}

async function fetchPipeline() {
  loading.value = true
  try {
    const detail = await getPipelineApi(pipelineId)
    pipeline.value = detail
    const latest = detail.runs[0]
    if (latest) {
      selectRun(latest)
    } else {
      currentRun.value = null
      selectedStageName.value = ''
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

async function viewRun(run: PipelineRun) {
  try {
    const full = await getPipelineRunApi(run.id)
    selectRun(full)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  }
}

async function handleRun() {
  running.value = true
  try {
    await runPipelineApi(pipelineId)
    ElMessage.success('流水线已触发')
    await fetchPipeline()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    running.value = false
  }
}

onMounted(fetchPipeline)
</script>

<style scoped>
.dv-head h1 { margin: 0; color: var(--dv-text-strong); font-size: 24px; font-weight: 680; letter-spacing: -.035em; }
.dv-head p { margin: 7px 0 0; color: var(--dv-muted); font-size: 12px; }
.dv-flow { margin-bottom: 14px; }
</style>
