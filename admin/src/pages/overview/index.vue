<template>
  <section class="overview-page">
    <div class="welcome-row">
      <div>
        <div class="eyebrow">MONDAY, DECEMBER 07, 2026 <span class="live-mark" /> 系统运行正常</div>
        <h1>早上好，欢迎回到工作台</h1>
        <p>这里是今天的 DevOps 交付概览，所有样例数据仅用于界面演示。</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="router.push('/dashboard/applications')">登记应用</el-button>
    </div>

    <div class="metric-grid">
      <article v-for="metric in metrics" :key="metric.label" class="metric-card">
        <div class="metric-top">
          <span>{{ metric.label }}</span>
          <div class="metric-icon" :class="metric.tone"><el-icon><component :is="metric.icon" /></el-icon></div>
        </div>
        <div class="metric-value">{{ metric.value }}<small>{{ metric.unit }}</small></div>
        <div class="metric-foot"><span :class="metric.changeTone">{{ metric.change }}</span>{{ metric.caption }}</div>
      </article>
    </div>

    <div class="overview-grid">
      <section class="panel delivery-panel">
        <div class="panel-heading">
          <div><h2>交付趋势</h2><p>近 7 天流水线执行概况</p></div>
          <el-tag effect="plain" round>本周</el-tag>
        </div>
        <div class="chart-area">
          <div class="chart-y-axis"><span>40</span><span>30</span><span>20</span><span>10</span><span>0</span></div>
          <div class="chart-main">
            <div class="chart-gridlines"><i v-for="line in 5" :key="line" /></div>
            <svg class="delivery-chart" viewBox="0 0 700 210" preserveAspectRatio="none" aria-label="近七天流水线趋势图">
              <defs>
                <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="#4a7bf1" stop-opacity=".2" />
                  <stop offset="100%" stop-color="#4a7bf1" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path d="M0,145 C45,128 58,132 100,119 S159,91 200,106 S258,135 300,94 S357,69 400,83 S460,103 500,67 S558,52 600,63 S656,39 700,26 V210 H0Z" fill="url(#areaFill)" />
              <path d="M0,145 C45,128 58,132 100,119 S159,91 200,106 S258,135 300,94 S357,69 400,83 S460,103 500,67 S558,52 600,63 S656,39 700,26" fill="none" stroke="#4a7bf1" stroke-width="3" vector-effect="non-scaling-stroke" />
              <path d="M0,171 C47,163 57,175 100,159 S158,149 200,155 S260,163 300,139 S360,127 400,140 S458,147 500,125 S555,111 600,123 S658,103 700,97" fill="none" stroke="#46bb9a" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" />
              <circle cx="500" cy="67" r="4" fill="#fff" stroke="#4a7bf1" stroke-width="3" vector-effect="non-scaling-stroke" />
            </svg>
            <div class="chart-x-axis"><span>12/01</span><span>12/02</span><span>12/03</span><span>12/04</span><span>12/05</span><span>12/06</span><span>12/07</span></div>
          </div>
        </div>
        <div class="chart-legend"><span><i class="legend-blue" />流水线执行</span><span><i class="legend-green" />成功执行</span><strong>成功率 {{ successRate }}</strong></div>
      </section>

      <section class="panel status-panel">
        <div class="panel-heading">
          <div><h2>系统健康度</h2><p>资源与服务状态</p></div>
          <el-button link type="primary" @click="router.push('/dashboard/systems')">查看系统 <el-icon><ArrowRight /></el-icon></el-button>
        </div>
        <div class="health-score">
          <div class="health-ring"><div><strong>{{ healthIndex }}</strong><span>健康指数</span></div></div>
          <div class="health-copy">
            <strong>{{ machineHealth.healthy >= machineHealth.total ? '运行状态良好' : '部分机器需关注' }}</strong>
            <span><i class="online-dot" /> {{ machineHealth.healthy }} 台机器正常</span>
            <span><i class="warning-dot" /> {{ machineHealth.total - machineHealth.healthy }} 项需要关注</span>
          </div>
        </div>
        <div class="resource-list">
          <div><span>生产环境</span><el-progress :percentage="72" :stroke-width="7" :show-text="false" /><strong>72%</strong></div>
          <div><span>预发环境</span><el-progress :percentage="46" :stroke-width="7" :show-text="false" color="#43b89a" /><strong>46%</strong></div>
          <div><span>测试环境</span><el-progress :percentage="58" :stroke-width="7" :show-text="false" color="#f2ae51" /><strong>58%</strong></div>
        </div>
      </section>
    </div>

    <div class="overview-grid lower-grid">
      <section class="panel pipeline-panel">
        <div class="panel-heading">
          <div><h2>最近流水线</h2><p>团队近期的构建与发布活动</p></div>
          <el-button link type="primary" @click="router.push('/dashboard/pipelines')">全部流水线 <el-icon><ArrowRight /></el-icon></el-button>
        </div>
        <div class="pipeline-list">
          <div v-for="item in pipelines" :key="item.name" class="pipeline-row">
            <div class="pipeline-state" :class="item.tone"><el-icon><component :is="item.icon" /></el-icon></div>
            <div class="pipeline-info"><strong>{{ item.name }}</strong><span>{{ item.application }} <i /> {{ item.branch }}</span></div>
            <span class="pipeline-duration">{{ item.duration }}</span>
            <el-tag :type="item.tag" effect="light" round size="small">{{ item.status }}</el-tag>
          </div>
        </div>
      </section>

      <section class="panel activity-panel">
        <div class="panel-heading">
          <div><h2>动态与待办</h2><p>需要留意的团队更新</p></div>
          <el-button link type="primary" @click="router.push('/dashboard/tasks')">任务中心 <el-icon><ArrowRight /></el-icon></el-button>
        </div>
        <div class="activity-list">
          <div v-for="activity in activities" :key="activity.title" class="activity-row">
            <div class="activity-avatar" :style="{ background: activity.color }">{{ activity.initial }}</div>
            <div class="activity-copy"><strong>{{ activity.title }}</strong><span>{{ activity.description }}</span></div>
            <time>{{ activity.time }}</time>
          </div>
        </div>
      </section>
    </div>

    <div class="quick-links">
      <span>快捷入口</span>
      <router-link v-for="link in quickLinks" :key="link.path" :to="link.path"><el-icon><component :is="link.icon" /></el-icon>{{ link.label }}<el-icon class="quick-arrow"><ArrowRight /></el-icon></router-link>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElIcon, ElProgress, ElTag } from 'element-plus'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/progress/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowRight,
  Box,
  CircleCheck,
  Clock,
  Cpu,
  Files,
  Plus,
  Promotion,
  Warning,
} from '@element-plus/icons-vue'
import { getOverviewApi, type OverviewData } from '@/api/devops'

const router = useRouter()
const overview = ref<OverviewData | null>(null)

const metricTones = ['blue', 'violet', 'green', 'amber']
const metricIcons = [Box, Cpu, Promotion, Clock]
const activityColors = ['#e9efff', '#e7f7f2', '#fff2e3']

const metrics = computed(() =>
  (overview.value?.metrics ?? []).map((item, index) => ({
    label: item.label,
    value: String(item.value).padStart(2, '0'),
    unit: item.unit,
    caption: item.caption,
    change: '',
    changeTone: 'positive',
    icon: metricIcons[index % metricIcons.length],
    tone: metricTones[index % metricTones.length],
  })),
)

const pipelines = computed(() =>
  (overview.value?.recentPipelines ?? []).map((item) => {
    const status = item.lastRun?.status ?? item.status
    const tone = status === '失败' ? 'failed' : status === '运行中' ? 'running' : 'success'
    return {
      name: item.name,
      application: item.application,
      branch: item.branch,
      duration: item.lastRun?.startedAt ?? '—',
      status,
      tag: tone === 'failed' ? ('danger' as const) : tone === 'running' ? ('warning' as const) : ('success' as const),
      icon: tone === 'failed' ? Warning : tone === 'running' ? Clock : CircleCheck,
      tone,
    }
  }),
)

const activities = computed(() =>
  (overview.value?.systems ?? []).slice(0, 3).map((item, index) => ({
    initial: item.owner.slice(0, 1),
    color: activityColors[index % activityColors.length],
    title: `${item.owner} 维护的系统「${item.name}」`,
    description: `${item.applications} 个应用 · ${item.status}`,
    time: item.updatedAt ?? '',
  })),
)

const machineHealth = computed(() => overview.value?.machines ?? { total: 0, healthy: 0 })
const healthIndex = computed(() =>
  machineHealth.value.total ? Math.round((machineHealth.value.healthy / machineHealth.value.total) * 100) : 100,
)
const successRate = computed(() => {
  const list = pipelines.value
  if (!list.length) return '—'
  const ok = list.filter((item) => item.status === '成功').length
  return `${((ok / list.length) * 100).toFixed(1)}%`
})

onMounted(async () => {
  try {
    overview.value = await getOverviewApi()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '概览数据加载失败')
  }
})

const quickLinks = [
  { label: '应用管理', path: '/dashboard/applications', icon: Box },
  { label: '流水线', path: '/dashboard/pipelines', icon: Promotion },
  { label: '代码仓库', path: '/dashboard/repositories', icon: Files },
  { label: '测试计划', path: '/dashboard/testing', icon: CircleCheck },
]
</script>

<style scoped>
.overview-page { display: flex; flex-direction: column; gap: 20px; max-width: 1440px; margin: 0 auto; }
.welcome-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; }
.eyebrow { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; color: #96a0b1; font-size: 10px; font-weight: 650; letter-spacing: .1em; }
.live-mark { width: 6px; height: 6px; margin-left: 3px; border-radius: 50%; background: #35b783; box-shadow: 0 0 0 3px #e7f7ef; }
.welcome-row h1 { color: #1b2940; font-size: 24px; font-weight: 680; letter-spacing: -.035em; }
.welcome-row p { margin-top: 7px; color: #8490a3; font-size: 12px; }
.welcome-row :deep(.el-button) { height: 36px; }
.metric-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.metric-card, .panel { border: 1px solid #e9edf4; border-radius: 11px; background: #fff; box-shadow: 0 3px 14px rgb(27 47 79 / 3%); }
.metric-card { min-height: 130px; padding: 17px 19px; }
.metric-top { display: flex; align-items: center; justify-content: space-between; color: #768398; font-size: 12px; }
.metric-icon { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 9px; font-size: 16px; }
.metric-icon.blue { background: #eef3ff; color: #4e79e8; }
.metric-icon.violet { background: #f2efff; color: #8b70df; }
.metric-icon.green { background: #eaf8f3; color: #35ad87; }
.metric-icon.amber { background: #fff5e9; color: #e1a143; }
.metric-value { margin-top: 8px; color: #1c2940; font-size: 27px; font-weight: 680; letter-spacing: -.04em; line-height: 1.1; }
.metric-value small { margin-left: 5px; color: #8995a7; font-size: 12px; font-weight: 450; letter-spacing: 0; }
.metric-foot { display: flex; gap: 6px; margin-top: 8px; color: #9aa4b2; font-size: 10px; }
.positive { color: #30a980; font-weight: 650; }
.attention { color: #e19b39; font-weight: 650; }
.overview-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(340px, 1fr); gap: 16px; }
.panel { min-width: 0; padding: 20px 21px; }
.panel-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.panel-heading h2 { color: #27354b; font-size: 14px; font-weight: 650; }
.panel-heading p { margin-top: 5px; color: #9aa4b3; font-size: 10px; }
.panel-heading :deep(.el-tag) { font-size: 10px; }
.panel-heading :deep(.el-button) { font-size: 11px; }
.chart-area { display: flex; height: 207px; margin-top: 16px; }
.chart-y-axis { display: flex; flex-direction: column; justify-content: space-between; padding: 2px 10px 20px 0; color: #a7afbc; font-size: 9px; }
.chart-main { position: relative; flex: 1; }
.chart-gridlines { position: absolute; inset: 0 0 20px; display: flex; flex-direction: column; justify-content: space-between; }
.chart-gridlines i { border-top: 1px dashed #edf0f5; }
.delivery-chart { position: absolute; inset: 0 0 19px; width: 100%; height: calc(100% - 19px); overflow: visible; }
.chart-x-axis { position: absolute; right: 0; bottom: 0; left: 0; display: flex; justify-content: space-between; color: #a7afbc; font-size: 9px; }
.chart-legend { display: flex; align-items: center; gap: 17px; margin-top: 6px; color: #8290a4; font-size: 10px; }
.chart-legend span { display: flex; align-items: center; gap: 6px; }
.chart-legend i { width: 7px; height: 7px; border-radius: 50%; }
.legend-blue { background: #4a7bf1; }
.legend-green { background: #46bb9a; }
.chart-legend strong { margin-left: auto; color: #41516b; font-size: 11px; }
.health-score { display: flex; align-items: center; gap: 21px; margin: 20px 0 18px; }
.health-ring { display: grid; width: 100px; height: 100px; flex: 0 0 100px; place-items: center; border-radius: 50%; background: conic-gradient(#43b88f 0deg 353deg, #edf3ef 353deg 360deg); }
.health-ring::before { position: absolute; width: 78px; height: 78px; border-radius: 50%; background: #fff; content: ''; }
.health-ring > div { z-index: 1; display: flex; flex-direction: column; align-items: center; }
.health-ring strong { color: #23344c; font-size: 27px; line-height: 1.1; }
.health-ring span { color: #97a1b0; font-size: 9px; }
.health-copy { display: flex; flex-direction: column; gap: 8px; color: #8a96a8; font-size: 10px; }
.health-copy strong { margin-bottom: 2px; color: #35435b; font-size: 12px; }
.online-dot, .warning-dot { display: inline-block; width: 6px; height: 6px; margin-right: 5px; border-radius: 50%; background: #42b58b; }
.warning-dot { background: #eca941; }
.resource-list { display: flex; flex-direction: column; gap: 12px; padding-top: 16px; border-top: 1px solid #f0f2f6; }
.resource-list > div { display: grid; grid-template-columns: 66px 1fr 33px; align-items: center; gap: 9px; color: #8995a7; font-size: 10px; }
.resource-list strong { color: #647189; font-size: 10px; font-weight: 550; text-align: right; }
.resource-list :deep(.el-progress-bar__outer) { background: #f0f2f7; }
.lower-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.pipeline-list, .activity-list { margin-top: 11px; }
.pipeline-row { display: flex; align-items: center; gap: 11px; min-height: 57px; border-bottom: 1px solid #f1f3f7; }
.pipeline-row:last-child, .activity-row:last-child { border-bottom: 0; }
.pipeline-state { display: grid; width: 30px; height: 30px; flex: 0 0 30px; place-items: center; border-radius: 9px; font-size: 14px; }
.pipeline-state.success { background: #eaf8f2; color: #38ad83; }
.pipeline-state.running { background: #fff5e8; color: #e0a144; }
.pipeline-state.failed { background: #fff0ee; color: #df6b5e; }
.pipeline-info { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 4px; }
.pipeline-info strong { overflow: hidden; color: #37445a; font-size: 11px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.pipeline-info span { color: #9aa4b3; font-size: 9px; }
.pipeline-info span i { display: inline-block; width: 3px; height: 3px; margin: 0 5px 2px; border-radius: 50%; background: #b6bfcb; }
.pipeline-duration { color: #9aa4b3; font-size: 9px; white-space: nowrap; }
.pipeline-row :deep(.el-tag) { font-size: 9px; }
.activity-row { display: flex; align-items: flex-start; gap: 10px; min-height: 57px; padding: 10px 0; border-bottom: 1px solid #f1f3f7; }
.activity-avatar { display: grid; width: 28px; height: 28px; flex: 0 0 28px; place-items: center; border-radius: 9px; color: #586c8a; font-size: 11px; font-weight: 650; }
.activity-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 4px; }
.activity-copy strong { overflow: hidden; color: #46536a; font-size: 10px; font-weight: 550; text-overflow: ellipsis; white-space: nowrap; }
.activity-copy span, .activity-row time { color: #9aa4b3; font-size: 9px; }
.activity-row time { padding-top: 2px; white-space: nowrap; }
.quick-links { display: flex; align-items: center; gap: 11px; padding: 0 1px 4px; }
.quick-links > span { margin-right: 4px; color: #97a1b0; font-size: 10px; white-space: nowrap; }
.quick-links a { display: flex; align-items: center; gap: 7px; min-height: 36px; padding: 0 12px; border: 1px solid #e9edf4; border-radius: 8px; background: #fff; color: #5e6c82; font-size: 10px; transition: border-color .15s, color .15s; }
.quick-links a:hover { border-color: #c9d7fb; color: #4777e7; }
.quick-links a > .el-icon:first-child { color: #6b89d7; font-size: 13px; }
.quick-arrow { margin-left: 7px; color: #aab3c0; font-size: 10px; }
@media (max-width: 1050px) {
  .metric-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .overview-grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .welcome-row { align-items: flex-start; }
  .welcome-row h1 { font-size: 20px; }
  .welcome-row :deep(.el-button) { padding: 0 10px; }
  .metric-grid { gap: 9px; }
  .metric-card { min-height: 118px; padding: 13px; }
  .metric-value { font-size: 23px; }
  .panel { padding: 16px 14px; }
  .pipeline-duration { display: none; }
  .quick-links { flex-wrap: wrap; }
  .quick-links > span { width: 100%; }
}
</style>
