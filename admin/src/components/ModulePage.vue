<template>
  <section v-if="definition" class="module-page">
    <div class="page-heading">
      <div>
        <div class="eyebrow">{{ definition.group }} / DevOps 工作台</div>
        <h1>{{ definition.title }}</h1>
        <p>{{ definition.description }}</p>
      </div>
      <div class="heading-actions">
        <el-tag effect="plain" type="info" round>
          <el-icon class="tag-icon"><DataAnalysis /></el-icon>
          演示数据
        </el-tag>
        <el-button :icon="Refresh" circle aria-label="刷新列表" @click="refreshList" />
        <el-button type="primary" :icon="Plus" @click="createVisible = true">新建{{ definition.primaryLabel }}</el-button>
      </div>
    </div>

    <div class="module-summary">
      <div class="summary-copy">
        <span class="summary-label">资源总数</span>
        <strong>{{ records.length }}</strong>
        <span class="summary-hint">当前工作区的{{ definition.title }}记录</span>
      </div>
      <div class="summary-divider" />
      <div class="summary-copy">
        <span class="summary-label">运行正常</span>
        <strong>{{ healthyCount }}</strong>
        <span class="summary-hint"><span class="health-dot" />状态稳定的资源</span>
      </div>
      <div class="summary-side">
        <div class="summary-icon"><el-icon><TrendCharts /></el-icon></div>
        <span>所有信息均为本地演示数据</span>
      </div>
    </div>

    <div class="table-card">
      <div class="table-toolbar">
        <div>
          <h2>{{ definition.title }}列表</h2>
          <span class="table-caption">共 {{ filteredRecords.length }} 条记录</span>
        </div>
        <div class="filters">
          <el-select v-model="statusFilter" clearable placeholder="全部状态" class="status-select">
            <el-option v-for="status in statuses" :key="status" :label="status" :value="status" />
          </el-select>
          <el-input
            v-model="keyword"
            clearable
            placeholder="搜索名称、负责人..."
            :prefix-icon="Search"
            class="search-input"
          />
        </div>
      </div>

      <el-table :data="filteredRecords" class="records-table" row-key="_id">
        <el-table-column
          v-for="column in definition.columns"
          :key="column.key"
          :prop="column.key"
          :label="column.label"
          min-width="130"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <template v-if="column.key === 'status' || column.key === 'state'">
              <el-tag :type="statusType(String(row[column.key]))" effect="light" round size="small">
                <span class="status-dot" />{{ row[column.key] }}
              </el-tag>
            </template>
            <span v-else-if="column.key === 'level'" class="log-level" :class="`level-${String(row[column.key]).toLowerCase()}`">
              {{ row[column.key] }}
            </span>
            <span v-else-if="column.key === definition.columns[0]?.key" class="primary-cell">{{ row[column.key] }}</span>
            <span v-else class="normal-cell">{{ row[column.key] }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="96" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetails(row)">查看</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="没有找到匹配记录" :image-size="88" />
        </template>
      </el-table>

      <div class="table-footer">
        <span>展示本地样例数据，接入后端后将在此呈现实时信息</span>
        <el-pagination
          small
          background
          layout="prev, pager, next"
          :total="filteredRecords.length"
          :page-size="10"
        />
      </div>
    </div>

    <el-dialog v-model="createVisible" :title="`新建${definition.primaryLabel}`" width="460px" destroy-on-close>
      <el-form label-position="top" @submit.prevent="createRecord">
        <el-form-item :label="definition.primaryLabel" required>
          <el-input v-model="newName" :placeholder="`请输入${definition.primaryLabel}`" maxlength="48" show-word-limit />
        </el-form-item>
        <el-form-item label="负责人（选填）">
          <el-input v-model="newOwner" placeholder="请输入负责人" maxlength="24" />
        </el-form-item>
        <div class="demo-notice">当前为前端演示，新建内容仅保存在本次页面会话中。</div>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!newName.trim()" @click="createRecord">创建记录</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="detailsVisible" :title="detailTitle" size="420px">
      <div class="detail-list" v-if="selectedRecord">
        <div v-for="column in definition.columns" :key="column.key" class="detail-row">
          <span>{{ column.label }}</span>
          <strong>{{ selectedRecord[column.key] ?? '-' }}</strong>
        </div>
      </div>
      <div class="drawer-note">此页面展示样例信息。真实数据、日志下载和资源操作将在后续接入后端服务时开放。</div>
    </el-drawer>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElDrawer, ElEmpty, ElForm, ElFormItem, ElIcon, ElInput, ElOption, ElPagination, ElSelect, ElTable, ElTableColumn, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/drawer/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/pagination/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { DataAnalysis, Plus, Refresh, Search, TrendCharts } from '@element-plus/icons-vue'
import { moduleDefinitions, type ModuleRecord } from '@/data/moduleRegistry'

const route = useRoute()
const definition = computed(() => moduleDefinitions[String(route.meta.moduleKey)])
const keyword = ref('')
const statusFilter = ref('')
const createVisible = ref(false)
const detailsVisible = ref(false)
const newName = ref('')
const newOwner = ref('')
const selectedRecord = ref<ModuleRecord | null>(null)
const records = ref<(ModuleRecord & { _id: number })[]>([])
let nextId = 1

watch(definition, (current) => {
  records.value = current ? current.records.map((record) => ({ ...record, _id: nextId++ })) : []
  keyword.value = ''
  statusFilter.value = ''
}, { immediate: true })

const statuses = computed(() => {
  const statusColumn = definition.value?.columns.find((column) => column.key === 'status' || column.key === 'state')
  if (!statusColumn) return []
  return [...new Set(records.value.map((record) => String(record[statusColumn.key] ?? '')))].filter(Boolean)
})

const filteredRecords = computed(() => {
  const query = keyword.value.trim().toLocaleLowerCase()
  const statusColumn = definition.value?.columns.find((column) => column.key === 'status' || column.key === 'state')
  return records.value.filter((record) => {
    const matchesKeyword = !query || Object.entries(record)
      .filter(([key]) => key !== '_id')
      .some(([, value]) => String(value).toLocaleLowerCase().includes(query))
    const matchesStatus = !statusFilter.value || !statusColumn || record[statusColumn.key] === statusFilter.value
    return matchesKeyword && matchesStatus
  })
})

const healthyCount = computed(() => records.value.filter((record) => {
  const status = String(record.status ?? record.state ?? '')
  return !['失败', '异常', '待配置', '待授权', '维护中', '已暂停'].includes(status)
}).length)

const detailTitle = computed(() => {
  if (!selectedRecord.value || !definition.value) return '记录详情'
  const primaryKey = definition.value.columns[0]?.key
  return String(selectedRecord.value[primaryKey] ?? '记录详情')
})

const statusType = (status: string): 'success' | 'warning' | 'danger' | 'info' => {
  if (['运行中', '成功', '已完成', '已启用', '在线', '正常', '已同步', '已配置'].includes(status)) return 'success'
  if (['进行中', '维护中', '规划中', '待处理', '待运行', '待授权', '需关注'].includes(status)) return 'warning'
  if (['失败', '异常'].includes(status)) return 'danger'
  return 'info'
}

const refreshList = () => ElMessage.success('演示列表已刷新')

const createRecord = () => {
  if (!definition.value || !newName.value.trim()) return
  const firstColumn = definition.value.columns[0]
  const record: ModuleRecord & { _id: number } = {
    _id: nextId++,
    [firstColumn?.key ?? 'name']: newName.value.trim(),
    status: '待处理',
  }
  const ownerColumn = definition.value.columns.find((column) => ['owner', 'leader'].includes(column.key))
  if (ownerColumn && newOwner.value.trim()) record[ownerColumn.key] = newOwner.value.trim()
  records.value.unshift(record)
  createVisible.value = false
  newName.value = ''
  newOwner.value = ''
  ElMessage.success('已添加演示记录')
}

const openDetails = (record: ModuleRecord) => {
  selectedRecord.value = record
  detailsVisible.value = true
}
</script>

<style scoped>
.module-page { display: flex; flex-direction: column; gap: 22px; max-width: 1440px; margin: 0 auto; }
.page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
.eyebrow { margin-bottom: 9px; color: #8792a6; font-size: 12px; letter-spacing: .04em; }
.page-heading h1 { color: #18243a; font-size: 25px; font-weight: 680; letter-spacing: -.035em; }
.page-heading p { margin-top: 7px; color: #7d899d; font-size: 13px; }
.heading-actions { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.heading-actions :deep(.el-button) { height: 36px; }
.tag-icon { margin-right: 4px; }
.module-summary { display: flex; align-items: center; min-height: 112px; padding: 20px 26px; border: 1px solid #e8edf4; border-radius: 12px; background: linear-gradient(110deg, #fff 10%, #f8faff); box-shadow: 0 3px 14px rgb(27 47 79 / 3%); }
.summary-copy { display: flex; flex-direction: column; min-width: 180px; gap: 3px; }
.summary-label { color: #728097; font-size: 12px; }
.summary-copy strong { color: #18243a; font-size: 25px; line-height: 1.2; font-weight: 680; }
.summary-hint { display: flex; align-items: center; gap: 6px; color: #98a2b2; font-size: 11px; }
.summary-divider { width: 1px; height: 56px; margin: 0 34px 0 14px; background: #e7ebf2; }
.health-dot { width: 6px; height: 6px; border-radius: 50%; background: #28b47d; }
.summary-side { display: flex; align-items: center; gap: 12px; margin-left: auto; color: #8b96a8; font-size: 12px; }
.summary-icon { display: grid; width: 42px; height: 42px; place-items: center; border-radius: 12px; background: #edf3ff; color: #4778ed; font-size: 19px; }
.table-card { overflow: hidden; border: 1px solid #e8edf4; border-radius: 12px; background: #fff; box-shadow: 0 3px 14px rgb(27 47 79 / 3%); }
.table-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 20px 22px 17px; }
.table-toolbar h2 { color: #27344a; font-size: 15px; font-weight: 650; }
.table-caption { display: block; margin-top: 5px; color: #9aa4b3; font-size: 11px; }
.filters { display: flex; align-items: center; gap: 10px; }
.status-select { width: 132px; }
.search-input { width: 230px; }
.records-table { width: 100%; }
.records-table :deep(th.el-table__cell) { height: 44px; background: #f8f9fc; color: #778398; font-size: 11px; font-weight: 600; }
.records-table :deep(td.el-table__cell) { height: 56px; color: #566276; font-size: 12px; }
.records-table :deep(.el-table__inner-wrapper::before) { height: 0; }
.primary-cell { color: #25334b; font-weight: 600; }
.normal-cell { color: #68758a; }
.status-dot { display: inline-block; width: 6px; height: 6px; margin-right: 6px; border-radius: 50%; background: currentColor; vertical-align: 1px; }
.log-level { display: inline-block; padding: 2px 7px; border-radius: 5px; background: #f0f3f8; color: #748096; font-size: 10px; font-weight: 700; }
.level-error { background: #fff0ee; color: #e56659; }
.level-warn { background: #fff7e8; color: #cf922f; }
.level-info { background: #edf4ff; color: #4b7de3; }
.table-footer { display: flex; align-items: center; justify-content: space-between; min-height: 56px; padding: 0 22px; border-top: 1px solid #f0f2f6; color: #9aa4b3; font-size: 11px; }
.demo-notice, .drawer-note { padding: 11px 13px; border-radius: 7px; background: #f5f8fd; color: #8090a8; font-size: 12px; line-height: 1.7; }
.detail-list { display: flex; flex-direction: column; }
.detail-row { display: flex; justify-content: space-between; gap: 20px; padding: 15px 0; border-bottom: 1px solid #edf0f5; font-size: 13px; }
.detail-row span { color: #8994a6; }
.detail-row strong { color: #344158; font-weight: 550; text-align: right; }
.drawer-note { margin-top: 24px; }
@media (max-width: 760px) {
  .page-heading { align-items: flex-start; flex-direction: column; }
  .heading-actions { width: 100%; flex-wrap: wrap; }
  .module-summary { padding: 17px; }
  .summary-copy { min-width: 110px; }
  .summary-divider { margin-right: 18px; margin-left: 4px; }
  .summary-side { display: none; }
  .table-toolbar { align-items: flex-start; flex-direction: column; }
  .filters { width: 100%; }
  .search-input { flex: 1; }
  .table-footer > span { max-width: 56%; }
}
</style>
