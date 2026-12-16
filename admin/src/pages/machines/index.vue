<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>机器管理</h1>
        <p>维护部署机器的规格、环境与端口分配，掌握机器运行状态与端口占用情况。</p>
      </div>
      <div class="dv-head-actions">
        <el-button type="primary" :icon="Plus" @click="openCreate">申请机器</el-button>
      </div>
    </div>

    <div class="dv-stat-grid">
      <div class="dv-stat">
        <div class="label">机器总数</div>
        <div class="value">{{ stats.total }}</div>
        <div class="caption">全部登记机器</div>
      </div>
      <div class="dv-stat">
        <div class="label">运行中</div>
        <div class="value">{{ stats.running }}</div>
        <div class="caption">状态为运行中</div>
      </div>
      <div class="dv-stat">
        <div class="label">维护中</div>
        <div class="value">{{ stats.maintenance }}</div>
        <div class="caption">处于维护状态</div>
      </div>
      <div class="dv-stat">
        <div class="label">端口总数</div>
        <div class="value">{{ ports.length }}</div>
        <div class="caption">已分配的服务端口</div>
      </div>
    </div>

    <div class="dv-toolbar">
      <el-input
        v-model="keyword"
        class="machine-search"
        placeholder="搜索机器名称或 IP"
        clearable
        @keyup.enter="load"
        @clear="load"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
    </div>

    <div class="dv-card pad-0 machine-card" v-loading="loading">
      <el-tabs v-model="activeTab" class="machine-tabs">
        <el-tab-pane label="机器列表" name="machines">
          <el-table :data="items" style="width: 100%">
            <el-table-column prop="name" label="机器名称" min-width="150" />
            <el-table-column label="内网 IP" min-width="140">
              <template #default="{ row }">
                <span class="dv-mono">{{ row.ip }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="os" label="操作系统" min-width="140" />
            <el-table-column label="规格" min-width="220">
              <template #default="{ row }">{{ row.cpu }} / {{ row.memory }} / {{ row.disk }}</template>
            </el-table-column>
            <el-table-column prop="room" label="机房" min-width="150" />
            <el-table-column prop="owner" label="负责人" width="120" />
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="statusTagType(row.status)" effect="light" round size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="标签" min-width="160">
              <template #default="{ row }">
                <el-tag v-for="tag in row.tags" :key="tag" class="tag-gap" effect="plain" size="small">{{ tag }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="110" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openPort(row)">新增端口</el-button>
              </template>
            </el-table-column>
            <template #empty><el-empty description="暂无机器" /></template>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="端口管理" name="ports">
          <div class="port-filter">
            <span class="dv-muted">按机器筛选</span>
            <el-select v-model="machineFilter" placeholder="全部机器" clearable class="filter-select">
              <el-option v-for="machine in items" :key="machine.id" :label="machine.name" :value="machine.name" />
            </el-select>
          </div>
          <el-table :data="filteredPorts" style="width: 100%">
            <el-table-column prop="machine" label="机器" min-width="150" />
            <el-table-column label="IP" min-width="140">
              <template #default="{ row }">
                <span class="dv-mono">{{ row.ip }}</span>
              </template>
            </el-table-column>
            <el-table-column label="端口" width="110">
              <template #default="{ row }">
                <span class="dv-mono">{{ row.port }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="protocol" label="协议" width="110" />
            <el-table-column prop="application" label="关联应用" min-width="160" />
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <el-tag :type="statusTagType(row.status)" effect="light" round size="small">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <template #empty><el-empty description="暂无端口数据" /></template>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog v-model="createVisible" title="申请机器" width="580px">
      <el-form :model="form" label-width="92px">
        <el-form-item label="机器名称" required>
          <el-input v-model="form.name" placeholder="请输入机器名称" />
        </el-form-item>
        <el-form-item label="操作系统">
          <el-select v-model="form.os" placeholder="请选择操作系统" class="w-full">
            <el-option v-for="os in osOptions" :key="os" :label="os" :value="os" />
          </el-select>
        </el-form-item>
        <el-form-item label="CPU">
          <el-select v-model="form.cpu" placeholder="请选择 CPU" class="w-full">
            <el-option v-for="cpu in cpuOptions" :key="cpu" :label="cpu" :value="cpu" />
          </el-select>
        </el-form-item>
        <el-form-item label="内存">
          <el-select v-model="form.memory" placeholder="请选择内存" class="w-full">
            <el-option v-for="memory in memoryOptions" :key="memory" :label="memory" :value="memory" />
          </el-select>
        </el-form-item>
        <el-form-item label="磁盘">
          <el-input v-model="form.disk" placeholder="200 GB SSD" />
        </el-form-item>
        <el-form-item label="机房">
          <el-select v-model="form.room" placeholder="请选择机房" class="w-full">
            <el-option v-for="room in roomOptions" :key="room" :label="room" :value="room" />
          </el-select>
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="form.owner" placeholder="请输入负责人" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitCreate">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="portVisible" title="新增端口" width="480px">
      <el-form label-width="92px">
        <el-form-item label="所属机器">
          <span class="dv-strong">{{ portMachine?.name || '—' }}</span>
        </el-form-item>
        <el-form-item label="端口号" required>
          <el-input-number v-model="portForm.port" :min="1" :max="65535" controls-position="right" />
        </el-form-item>
        <el-form-item label="协议">
          <el-radio-group v-model="portForm.protocol">
            <el-radio value="TCP">TCP</el-radio>
            <el-radio value="UDP">UDP</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="关联应用">
          <el-input v-model="portForm.application" placeholder="例如 workspace-web（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="portVisible = false">取消</el-button>
        <el-button type="primary" :loading="portSubmitting" @click="submitPort">提交</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ElButton, ElDialog, ElEmpty, ElForm, ElFormItem, ElIcon, ElInput, ElInputNumber, ElOption, ElRadio, ElRadioGroup, ElSelect, ElTabPane, ElTable, ElTableColumn, ElTabs, ElTag } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/form/style/css'
import 'element-plus/es/components/form-item/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/input-number/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/radio/style/css'
import 'element-plus/es/components/radio-group/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/tab-pane/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tabs/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  createMachineApi,
  createMachinePortApi,
  listMachinesApi,
  type MachineItem,
  type MachinePortRow,
} from '@/api/devops'

const osOptions = ['Ubuntu 22.04', 'CentOS 7.9', 'Windows Server']
const cpuOptions = ['2核', '4核', '8核', '16核']
const memoryOptions = ['4 GB', '8 GB', '16 GB', '32 GB']
const roomOptions = ['华东-可用区 A', '华东-可用区 B', '华北-可用区 A']

const loading = ref(false)
const items = ref<MachineItem[]>([])
const ports = ref<MachinePortRow[]>([])
const keyword = ref('')
const activeTab = ref('machines')
const machineFilter = ref('')

const stats = computed(() => {
  let running = 0
  let maintenance = 0
  for (const item of items.value) {
    if (item.status === '运行中') running += 1
    if (item.status === '维护中') maintenance += 1
  }
  return { total: items.value.length, running, maintenance }
})

const filteredPorts = computed(() =>
  machineFilter.value ? ports.value.filter((row) => row.machine === machineFilter.value) : ports.value,
)

function statusTagType(status: string): 'success' | 'warning' | 'info' | 'danger' {
  if (status === '运行中') return 'success'
  if (status === '维护中') return 'warning'
  if (status === '已下线') return 'danger'
  return 'info'
}

async function load() {
  loading.value = true
  try {
    const data = await listMachinesApi({ keyword: keyword.value || undefined })
    items.value = data.items
    ports.value = data.ports
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

interface MachineForm {
  name: string
  os: string
  cpu: string
  memory: string
  disk: string
  room: string
  owner: string
}

function createEmptyForm(): MachineForm {
  return { name: '', os: 'Ubuntu 22.04', cpu: '4核', memory: '8 GB', disk: '200 GB SSD', room: '华东-可用区 A', owner: '' }
}

const createVisible = ref(false)
const submitting = ref(false)
const form = reactive<MachineForm>(createEmptyForm())

function openCreate() {
  Object.assign(form, createEmptyForm())
  createVisible.value = true
}

async function submitCreate() {
  if (!form.name.trim()) {
    ElMessage.warning('请输入机器名称')
    return
  }
  submitting.value = true
  try {
    await createMachineApi({
      name: form.name.trim(),
      os: form.os,
      cpu: form.cpu,
      memory: form.memory,
      disk: form.disk,
      room: form.room,
      owner: form.owner.trim(),
    })
    ElMessage.success('申请成功')
    createVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    submitting.value = false
  }
}

const portVisible = ref(false)
const portSubmitting = ref(false)
const portMachine = ref<MachineItem | null>(null)
const portForm = reactive({ port: 8080, protocol: 'TCP', application: '' })

function openPort(machine: MachineItem) {
  portMachine.value = machine
  portForm.port = 8080
  portForm.protocol = 'TCP'
  portForm.application = ''
  portVisible.value = true
}

async function submitPort() {
  if (!portMachine.value) return
  portSubmitting.value = true
  try {
    await createMachinePortApi(portMachine.value.id, {
      port: portForm.port,
      application: portForm.application.trim() || undefined,
      protocol: portForm.protocol,
    })
    ElMessage.success('端口已新增')
    portVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    portSubmitting.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.w-full {
  width: 100%;
}
.machine-search {
  width: 280px;
}
.machine-card {
  overflow: hidden;
}
:deep(.machine-tabs .el-tabs__header) {
  margin: 0;
  padding: 0 20px;
}
:deep(.machine-tabs .el-tabs__content) {
  padding: 4px 8px 8px;
}
.tag-gap {
  margin: 0 4px 2px 0;
}
.port-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px 14px;
}
.filter-select {
  width: 220px;
}
@media (max-width: 720px) {
  .machine-search {
    width: 100%;
  }
}
</style>
