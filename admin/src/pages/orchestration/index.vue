<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>编排管理</h1>
        <p>以串行或并行模式编排流水线、检查与测试节点，统一运行并跟踪执行状态。</p>
      </div>
    </div>

    <div class="dv-card pad-0">
      <div v-loading="loading" class="dv-split">
        <div class="dv-split-panel">
          <div v-if="items.length" class="orch-list">
            <div
              v-for="item in items"
              :key="item.id"
              class="orch-item"
              :class="{ active: item.id === selectedId }"
              @click="selectItem(item.id)"
            >
              <div class="orch-name">{{ item.name }}</div>
              <div class="orch-sub">{{ item.system }}</div>
              <div class="orch-tags">
                <el-tag size="small" effect="plain">{{ item.mode }}</el-tag>
                <el-tag size="small" :type="statusTagType(item.status)">{{ item.status }}</el-tag>
              </div>
              <div class="orch-run">最近执行：{{ item.lastRun.status }}</div>
            </div>
          </div>
          <el-empty v-else description="暂无编排" :image-size="70" />
        </div>

        <div class="dv-split-content">
          <template v-if="selected">
            <div class="dv-card-head">
              <div>
                <h2 class="orch-title">
                  {{ selected.name }}
                  <el-tag size="small" effect="plain">{{ selected.mode }}</el-tag>
                  <el-tag size="small" :type="statusTagType(selected.status)">{{ selected.status }}</el-tag>
                </h2>
                <p>{{ selected.description }}</p>
              </div>
              <el-button type="primary" :loading="running" @click="run">运行编排</el-button>
            </div>

            <div class="dv-section-title">节点依赖流程</div>
            <div class="dv-flow">
              <template v-for="(node, index) in selected.nodes" :key="node.id">
                <div v-if="index > 0" class="dv-flow-arrow">{{ selected.mode === '并行' ? '∥' : '→' }}</div>
                <div class="dv-flow-node" :class="nodeClass(node.status)">
                  <div class="fn-title"><span class="fn-icon">{{ typeIcon(node.type) }}</span>{{ node.name }}</div>
                  <div class="fn-meta">{{ typeLabel(node.type) }} · {{ node.status }}</div>
                  <div v-if="node.dependsOn.length" class="dv-mono dv-muted">依赖: {{ node.dependsOn.map(nodeName).join('、') }}</div>
                </div>
              </template>
            </div>
          </template>
          <el-empty v-else description="请选择左侧编排" :image-size="80" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElEmpty, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { listOrchestrationsApi, runOrchestrationApi, type OrchestrationItem } from '@/api/devops'

type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'

const items = ref<OrchestrationItem[]>([])
const selectedId = ref('')
const loading = ref(false)
const running = ref(false)

const selected = computed(() => items.value.find((item) => item.id === selectedId.value))

function statusTagType(status: string): TagType {
  if (status === '成功' || status === '已完成') return 'success'
  if (status === '失败') return 'danger'
  if (status === '运行中' || status === '进行中') return 'warning'
  return 'info'
}

function nodeClass(status: string): string {
  if (status === '成功') return 'done'
  if (status === '运行中') return 'running'
  if (status === '失败') return 'failed'
  return 'waiting'
}

function typeLabel(type: string): string {
  if (type === 'pipeline') return '流水线'
  if (type === 'check') return '检查'
  if (type === 'test') return '测试'
  return type
}

function typeIcon(type: string): string {
  if (type === 'pipeline') return '⚙'
  if (type === 'check') return '✓'
  if (type === 'test') return '◎'
  return '•'
}

function nodeName(id: string): string {
  return selected.value?.nodes.find((node) => node.id === id)?.name ?? id
}

async function load() {
  loading.value = true
  try {
    const res = await listOrchestrationsApi()
    items.value = res.items
    if (!items.value.some((item) => item.id === selectedId.value)) {
      selectedId.value = items.value.length ? items.value[0].id : ''
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function selectItem(id: string) {
  selectedId.value = id
}

async function run() {
  if (!selected.value) return
  running.value = true
  try {
    await runOrchestrationApi(selected.value.id)
    ElMessage.success('编排已运行')
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    running.value = false
  }
}

onMounted(() => {
  load()
})
</script>

<style scoped>
.orch-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.orch-item {
  padding: 10px 11px;
  border: 1px solid var(--dv-border);
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.orch-item:hover {
  border-color: var(--dv-brand-line);
}

.orch-item.active {
  border-color: var(--dv-brand);
  background: var(--dv-brand-soft);
}

.orch-item .orch-name {
  color: var(--dv-text-strong);
  font-size: 12px;
  font-weight: 600;
}

.orch-item .orch-sub {
  margin-top: 4px;
  color: var(--dv-muted-2);
  font-size: 11px;
}

.orch-item .orch-tags {
  display: flex;
  gap: 6px;
  margin-top: 8px;
}

.orch-item .orch-run {
  margin-top: 6px;
  color: var(--dv-muted-2);
  font-size: 10px;
}

.orch-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dv-flow-node .fn-icon {
  font-size: 11px;
}
</style>
