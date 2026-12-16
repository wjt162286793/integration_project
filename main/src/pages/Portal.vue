<template>
  <div class="app-shell">
    <Header
      :active-section="activeSection"
      :show-return-to-console="isSubAppPage"
      :show-sub-app-navigation="isExchangePage"
    />
    <main ref="workspace" class="app-shell-main" :class="{ 'app-shell-main-subapp': isSubAppPage }">
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import Header from '@/components/Header.vue'

const workspace = ref<HTMLElement>()
const observer = new ResizeObserver(([entry]) => {
  if (entry) workspace.value?.style.setProperty('--workspace-height', entry.contentRect.height + 'px')
})
onMounted(() => {
  if (workspace.value) observer.observe(workspace.value)
})
onBeforeUnmount(() => observer.disconnect())

const route = useRoute()
const subAppRoutes = new Set(['exchange', 'bigdata', 'aisystem', 'devops'])
const activeSection = computed(() => route.name === 'settings' ? 'settings' : 'console')
const isSubAppPage = computed(() => subAppRoutes.has(route.name?.toString() ?? ''))
const isExchangePage = computed(() => route.name === 'exchange')
</script>

<style lang="less" scoped>
.app-shell {
  display: flex;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background: #f4f6fa;
}

.app-shell-main {
  min-width: 0;
  min-height: 0;
  flex: 1;
  overflow: auto;
}

.app-shell-main-subapp {
  padding: 0;
  overflow: hidden;
}

.app-shell-main-subapp :deep(.micro-app-host) {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}
</style>
