<template>
  <section class="dv-page" v-loading="loading">
    <div>
      <router-link class="dv-back" to="/dashboard/applications">
        <el-icon><ArrowLeft /></el-icon>返回应用列表
      </router-link>
    </div>

    <div v-if="app" class="dv-head">
      <div>
        <h1>{{ app.name }}</h1>
        <p>{{ app.description || '该应用暂无描述信息。' }}</p>
      </div>
      <div class="dv-head-actions">
        <el-tag effect="light" round size="small">{{ app.typeLabel }}</el-tag>
        <el-tag :type="statusTagType(app.status)" effect="light" round size="small">{{ app.status }}</el-tag>
        <el-button type="primary" :icon="Promotion" @click="goPipelines">查看流水线</el-button>
      </div>
    </div>

    <template v-if="app">
      <div class="dv-stat-grid">
        <div class="dv-stat">
          <div class="label">代码覆盖率</div>
          <div class="value">{{ app.qualityGate.coverage }}<small>%</small></div>
          <div class="caption">质量门禁指标</div>
        </div>
        <div class="dv-stat">
          <div class="label">重复率</div>
          <div class="value">{{ app.qualityGate.duplicated }}<small>%</small></div>
          <div class="caption">低于阈值方可放行</div>
        </div>
        <div class="dv-stat">
          <div class="label">阻断问题</div>
          <div class="value">{{ app.qualityGate.blockers }}</div>
          <div class="caption">需修复的严重问题</div>
        </div>
        <div class="dv-stat">
          <div class="label">门禁结果</div>
          <div class="value" :class="app.qualityGate.passed ? 'gate-pass' : 'gate-fail'">
            {{ app.qualityGate.passed ? '通过' : '未通过' }}
          </div>
          <div class="caption">质量门禁结论</div>
        </div>
      </div>

      <div class="dv-card">
        <h2 class="dv-section-title">基本信息</h2>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="所属系统">{{ app.system || '—' }}</el-descriptions-item>
          <el-descriptions-item label="负责人">{{ app.owner || '—' }}</el-descriptions-item>
          <el-descriptions-item label="代码仓库">
            <span class="dv-mono">{{ app.repository || '—' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="分支">{{ app.branch || '—' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ app.createdAt || '—' }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ app.updatedAt || '—' }}</el-descriptions-item>
          <el-descriptions-item label="成员" :span="2">
            <template v-if="app.members.length">
              <el-tag v-for="member in app.members" :key="member" class="member-tag" effect="plain" size="small">
                {{ member }}
              </el-tag>
            </template>
            <span v-else class="dv-muted">—</span>
          </el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">{{ app.description || '—' }}</el-descriptions-item>
        </el-descriptions>
      </div>

      <div class="dv-card">
        <h2 class="dv-section-title">环境列表</h2>
        <el-table :data="app.environments" style="width: 100%">
          <el-table-column prop="name" label="环境" min-width="140" />
          <el-table-column label="状态" width="120">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="light" round size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="访问地址" min-width="240">
            <template #default="{ row }">
              <el-link v-if="row.url" type="primary" :underline="false" :href="row.url" target="_blank">
                {{ row.url }}
              </el-link>
              <span v-else class="dv-muted">—</span>
            </template>
          </el-table-column>
          <template #empty><el-empty description="暂无环境" /></template>
        </el-table>
      </div>

      <div class="dv-card">
        <h2 class="dv-section-title">制品列表</h2>
        <el-table :data="app.packages" style="width: 100%">
          <el-table-column prop="name" label="制品名称" min-width="180" />
          <el-table-column prop="version" label="版本" width="140">
            <template #default="{ row }">
              <span class="dv-mono">{{ row.version }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="size" label="大小" width="120" />
          <el-table-column prop="uploadedAt" label="上传时间" min-width="170" />
          <template #empty><el-empty description="暂无制品" /></template>
        </el-table>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDescriptions, ElDescriptionsItem, ElEmpty, ElIcon, ElLink, ElTable, ElTableColumn, ElTag } from 'element-plus'
import { ArrowLeft } from '@element-plus/icons-vue'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/descriptions/style/css'
import 'element-plus/es/components/descriptions-item/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/link/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Promotion } from '@element-plus/icons-vue'
import { getApplicationApi, type ApplicationItem } from '@/api/devops'

const route = useRoute()
const router = useRouter()
const appId = String(route.params.id ?? '')

const loading = ref(false)
const app = ref<ApplicationItem | null>(null)

function statusTagType(status: string): 'success' | 'warning' | 'info' | 'danger' {
  if (status === '运行中') return 'success'
  if (status === '维护中') return 'warning'
  if (status === '已下线') return 'danger'
  return 'info'
}

function goPipelines() {
  if (!app.value) return
  router.push(`/dashboard/pipelines?application=${app.value.name}`)
}

async function load() {
  loading.value = true
  try {
    app.value = await getApplicationApi(appId)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
    router.push('/dashboard/applications')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.member-tag {
  margin: 0 6px 4px 0;
}
.gate-pass {
  color: var(--dv-success);
}
.gate-fail {
  color: var(--dv-danger);
}
</style>
