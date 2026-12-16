<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <h1>仓库管理</h1>
        <p>浏览团队代码仓库、分支与文件结构，快速了解各仓库的默认分支与最近提交情况。</p>
      </div>
    </div>

    <div class="dv-toolbar">
      <div class="dv-filters" />
      <el-input
        v-model="keyword"
        class="repo-search"
        placeholder="搜索仓库名称或路径"
        clearable
        @keyup.enter="load"
        @clear="load"
      >
        <template #prefix><el-icon><Search /></el-icon></template>
      </el-input>
    </div>

    <div class="dv-card pad-0" v-loading="loading">
      <div class="dv-split">
        <aside class="dv-split-panel">
          <div v-if="items.length" class="repo-list">
            <button
              v-for="repo in items"
              :key="repo.id"
              type="button"
              class="repo-item"
              :class="{ active: repo.id === selectedId }"
              @click="selectedId = repo.id"
            >
              <span class="repo-name">{{ repo.name }}</span>
              <span class="dv-mono repo-path">{{ repo.path }}</span>
            </button>
          </div>
          <el-empty v-else description="暂无仓库" :image-size="70" />
        </aside>

        <div class="dv-split-content">
          <template v-if="selected">
            <h2 class="dv-section-title">基本信息</h2>
            <el-descriptions :column="2" border class="repo-desc">
              <el-descriptions-item label="仓库名称">{{ selected.name }}</el-descriptions-item>
              <el-descriptions-item label="所属应用">{{ selected.application || '—' }}</el-descriptions-item>
              <el-descriptions-item label="仓库路径">
                <span class="dv-mono">{{ selected.path }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="默认分支">{{ selected.defaultBranch }}</el-descriptions-item>
              <el-descriptions-item label="可见性">{{ selected.visibility }}</el-descriptions-item>
              <el-descriptions-item label="更新时间">{{ selected.updatedAt }}</el-descriptions-item>
            </el-descriptions>

            <h2 class="dv-section-title repo-gap">分支列表</h2>
            <el-table :data="selected.branches" style="width: 100%">
              <el-table-column label="分支名" min-width="180">
                <template #default="{ row }">
                  <span class="dv-mono">{{ row.name }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="lastCommit" label="最近提交" min-width="260" show-overflow-tooltip />
              <el-table-column prop="author" label="提交人" width="130" />
              <el-table-column prop="updatedAt" label="时间" width="180" />
              <template #empty><el-empty description="暂无分支" :image-size="60" /></template>
            </el-table>

            <h2 class="dv-section-title repo-gap">文件列表</h2>
            <el-table :data="selected.files" style="width: 100%">
              <el-table-column label="名称" min-width="240">
                <template #default="{ row }">
                  <span class="file-name">
                    <el-icon class="file-icon">
                      <Folder v-if="isDir(row.type)" />
                      <Document v-else />
                    </el-icon>
                    <span class="dv-mono">{{ row.name }}</span>
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="类型" width="140">
                <template #default="{ row }">{{ isDir(row.type) ? '目录' : '文件' }}</template>
              </el-table-column>
              <el-table-column prop="size" label="大小" width="140" />
              <template #empty><el-empty description="暂无文件" :image-size="60" /></template>
            </el-table>
          </template>
          <el-empty v-else description="请选择左侧仓库查看详情" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ElDescriptions, ElDescriptionsItem, ElEmpty, ElIcon, ElInput, ElTable, ElTableColumn } from 'element-plus'
import { Document, Folder, Search } from '@element-plus/icons-vue'
import 'element-plus/es/components/descriptions/style/css'
import 'element-plus/es/components/descriptions-item/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { listRepositoriesApi, type RepositoryItem } from '@/api/devops'

const loading = ref(false)
const items = ref<RepositoryItem[]>([])
const keyword = ref('')
const selectedId = ref('')

const selected = computed(() => items.value.find((repo) => repo.id === selectedId.value) ?? null)

function isDir(type: string) {
  const value = (type || '').toLowerCase()
  return value === 'directory' || value === 'dir' || value === 'folder' || value.includes('dir')
}

async function load() {
  loading.value = true
  try {
    const data = await listRepositoriesApi({ keyword: keyword.value || undefined })
    items.value = data.items
    if (!items.value.some((repo) => repo.id === selectedId.value)) {
      selectedId.value = items.value[0]?.id ?? ''
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '请求失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.repo-search {
  width: 280px;
}
.repo-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.repo-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 9px 11px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background .15s, border-color .15s;
}
.repo-item:hover {
  background: #fff;
  border-color: var(--dv-border);
}
.repo-item.active {
  background: var(--dv-brand-soft);
  border-color: var(--dv-brand-line);
}
.repo-name {
  color: #33415a;
  font-size: 12px;
  font-weight: 620;
}
.repo-path {
  color: var(--dv-muted-2);
}
.repo-item.active .repo-name {
  color: var(--dv-brand);
}
.repo-desc {
  margin-bottom: 18px;
}
.repo-gap {
  margin-top: 22px;
}
.file-name {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #37445a;
}
.file-icon {
  color: #7f9bd6;
}
@media (max-width: 720px) {
  .repo-search {
    width: 100%;
  }
}
</style>
