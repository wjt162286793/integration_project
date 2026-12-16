<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <div class="eyebrow">组织与治理 / 日志管理</div>
        <h1>日志管理</h1>
        <p>集中查看流水线执行、服务运行与操作审计日志，支持按来源、应用、环境与级别筛选，并下载原始日志文件。</p>
      </div>
    </div>

    <div class="dv-toolbar">
      <div class="dv-filters">
        <el-select v-model="filters.source" placeholder="来源" clearable class="filter-item" @change="loadLogs">
          <el-option v-for="item in sourceOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-input
          v-model="filters.application"
          placeholder="应用"
          clearable
          class="filter-item"
          @change="loadLogs"
          @keyup.enter="loadLogs"
        />
        <el-select v-model="filters.environment" placeholder="环境" clearable class="filter-item" @change="loadLogs">
          <el-option v-for="item in environmentOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-select v-model="filters.level" placeholder="级别" clearable class="filter-item" @change="loadLogs">
          <el-option v-for="item in levelOptions" :key="item" :label="item" :value="item" />
        </el-select>
        <el-input
          v-model="filters.keyword"
          placeholder="关键字"
          clearable
          class="filter-item filter-keyword"
          @change="loadLogs"
          @keyup.enter="loadLogs"
        />
        <el-button type="primary" @click="loadLogs">查询</el-button>
        <el-button @click="resetFilters">重置</el-button>
      </div>
    </div>

    <div class="dv-card pad-0">
      <div class="dv-split">
        <div v-loading="loading" class="dv-split-panel">
          <div class="dv-list">
            <div
              v-for="file in files"
              :key="file.id"
              class="dv-list-row log-row"
              :class="{ active: file.id === selectedId }"
              @click="selectFile(file)"
            >
              <div class="dv-list-main">
                <strong class="dv-strong">{{ file.name }}</strong>
                <span>{{ file.source }} · {{ file.application }}</span>
                <span class="dv-caption">{{ file.environment }} · {{ file.size }} · {{ file.createdAt }}</span>
              </div>
              <el-tag size="small" effect="light" :type="levelTag(file.level)">{{ file.level }}</el-tag>
            </div>
          </div>
          <el-empty v-if="!loading && !files.length" description="暂无日志" :image-size="70" />
        </div>

        <div v-loading="contentLoading" class="dv-split-content">
          <template v-if="selectedFile">
            <div class="log-detail-head">
              <div class="log-detail-title">
                <div class="dv-strong">{{ selectedFile.name }}</div>
                <div class="dv-caption">
                  {{ selectedFile.source }} · {{ selectedFile.application }} · {{ selectedFile.environment }} ·
                  {{ selectedFile.size }}
                </div>
              </div>
              <div class="log-detail-actions">
                <el-tag effect="light" :type="levelTag(selectedFile.level)">{{ selectedFile.level }}</el-tag>
                <el-button type="primary" plain @click="handleDownload">下载</el-button>
              </div>
            </div>
            <pre class="dv-log">{{ content }}</pre>
          </template>
          <el-empty v-else description="请选择左侧日志文件" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElEmpty, ElInput, ElOption, ElSelect, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { downloadLogApi, getLogApi, listLogsApi, type LogFileItem } from '@/api/devops'

const loading = ref(false)
const contentLoading = ref(false)
const files = ref<LogFileItem[]>([])
const selectedId = ref('')
const content = ref('')

const filters = reactive({
  source: '',
  application: '',
  environment: '',
  level: '',
  keyword: '',
})

const sourceOptions = ['流水线执行日志', '服务运行日志', '操作审计日志']
const environmentOptions = ['测试环境', '预发环境', '生产环境', '全局']
const levelOptions = ['INFO', 'WARN', 'ERROR']

const selectedFile = computed(() => files.value.find((item) => item.id === selectedId.value) ?? null)

function levelTag(level: string): 'info' | 'warning' | 'danger' {
  if (level === 'ERROR') return 'danger'
  if (level === 'WARN') return 'warning'
  return 'info'
}

async function selectFile(file: LogFileItem) {
  selectedId.value = file.id
  contentLoading.value = true
  try {
    const detail = await getLogApi(file.id)
    content.value = detail.lines.join('\n')
  } catch (err) {
    content.value = ''
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    contentLoading.value = false
  }
}

async function loadLogs() {
  loading.value = true
  try {
    const data = await listLogsApi({
      source: filters.source || undefined,
      application: filters.application || undefined,
      environment: filters.environment || undefined,
      level: filters.level || undefined,
      keyword: filters.keyword || undefined,
    })
    files.value = data.items
    const stillExists = data.items.some((item) => item.id === selectedId.value)
    if (!stillExists) {
      const first = data.items[0]
      if (first) {
        await selectFile(first)
      } else {
        selectedId.value = ''
        content.value = ''
      }
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.source = ''
  filters.application = ''
  filters.environment = ''
  filters.level = ''
  filters.keyword = ''
  loadLogs()
}

async function handleDownload() {
  if (!selectedFile.value) return
  try {
    await downloadLogApi(selectedFile.value.id, selectedFile.value.name)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '下载失败')
  }
}

onMounted(loadLogs)
</script>

<style scoped>
.filter-item {
  width: 150px;
}
.filter-keyword {
  width: 180px;
}
.log-row {
  padding: 10px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background .15s;
}
.log-row:hover {
  background: #f4f7fe;
}
.log-row.active {
  background: var(--dv-brand-soft);
}
.log-row :deep(.el-tag) {
  font-size: 10px;
}
.log-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}
.log-detail-title {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}
.log-detail-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
</style>
