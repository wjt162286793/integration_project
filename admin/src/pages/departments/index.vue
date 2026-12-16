<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <div class="eyebrow">组织与治理 / 部门管理</div>
        <h1>部门管理</h1>
        <p>查看集团、分公司与团队的层级结构，查看各部门负责人、人数以及成员的角色、负责系统与当前迭代。</p>
      </div>
    </div>

    <div class="dv-card pad-0">
      <div class="dv-split">
        <div v-loading="loading" class="dv-split-panel">
          <el-tree
            v-if="tree.length"
            :data="tree"
            node-key="id"
            default-expand-all
            highlight-current
            :current-node-key="currentId"
            :props="{ label: 'name', children: 'children' }"
            @node-click="handleNodeClick"
          >
            <template #default="{ data }">
              <span class="tree-node">
                <span class="tree-name">{{ data.name }}</span>
                <span class="tree-count">{{ data.memberCount }} 人</span>
              </span>
            </template>
          </el-tree>
          <el-empty v-else-if="!loading" description="暂无部门" :image-size="70" />
        </div>

        <div class="dv-split-content">
          <template v-if="currentDept">
            <div class="dept-info">
              <div class="dept-item">
                <span class="dv-muted">部门名称</span>
                <strong class="dv-strong">{{ currentDept.name }}</strong>
              </div>
              <div class="dept-item">
                <span class="dv-muted">负责人</span>
                <strong class="dv-strong">{{ currentDept.leader || '—' }}</strong>
              </div>
              <div class="dept-item">
                <span class="dv-muted">部门人数</span>
                <strong class="dv-strong">{{ currentDept.memberCount }} 人</strong>
              </div>
              <div class="dept-item">
                <span class="dv-muted">层级类型</span>
                <strong class="dv-strong">{{ typeLabel(currentDept.type) }}</strong>
              </div>
            </div>

            <div class="dv-section-title">成员列表</div>
            <el-table v-loading="memberLoading" :data="members">
              <el-table-column prop="name" label="姓名" width="110" />
              <el-table-column label="账号" width="140">
                <template #default="{ row }">
                  <span class="dv-mono">{{ row.account }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="role" label="角色" width="120" />
              <el-table-column label="负责系统" min-width="180">
                <template #default="{ row }">
                  <template v-if="row.systems && row.systems.length">
                    <el-tag v-for="sys in row.systems" :key="sys" size="small" effect="plain" class="sys-tag">
                      {{ sys }}
                    </el-tag>
                  </template>
                  <span v-else class="dv-muted">—</span>
                </template>
              </el-table-column>
              <el-table-column prop="iteration" label="当前迭代" min-width="150" />
              <template #empty>
                <el-empty description="暂无成员" :image-size="70" />
              </template>
            </el-table>
          </template>
          <el-empty v-else description="请选择左侧部门" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ElEmpty, ElTable, ElTableColumn, ElTag, ElTree } from 'element-plus'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import 'element-plus/es/components/tree/style/css'
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  getDepartmentMembersApi,
  getDepartmentTreeApi,
  type DepartmentNode,
  type MemberItem,
} from '@/api/devops'

const loading = ref(false)
const memberLoading = ref(false)
const tree = ref<DepartmentNode[]>([])
const members = ref<MemberItem[]>([])
const currentId = ref('')

const currentDept = ref<DepartmentNode | null>(null)

const TYPE_LABELS: Record<string, string> = {
  group: '集团',
  branch: '分公司',
  team: '团队',
}

function typeLabel(type: string) {
  return TYPE_LABELS[type] ?? type
}

async function selectDept(dept: DepartmentNode) {
  currentId.value = dept.id
  currentDept.value = dept
  memberLoading.value = true
  try {
    members.value = await getDepartmentMembersApi(dept.id)
  } catch (err) {
    members.value = []
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    memberLoading.value = false
  }
}

function handleNodeClick(data: DepartmentNode) {
  selectDept(data)
}

async function loadTree() {
  loading.value = true
  try {
    tree.value = await getDepartmentTreeApi()
    const first = tree.value[0]
    if (first) await selectDept(first)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadTree)
</script>

<style scoped>
.tree-node {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-right: 6px;
}
.tree-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tree-count {
  color: var(--dv-muted-2);
  font-size: 11px;
  flex-shrink: 0;
}
.dept-info {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
  padding: 14px 16px;
  border: 1px solid var(--dv-border);
  border-radius: 10px;
  background: #fbfcfe;
}
.dept-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 11px;
}
.dept-item strong {
  font-size: 13px;
}
.sys-tag {
  margin: 2px 4px 2px 0;
}
</style>
