
<template>
  <div class="app-shell">
    <LeftMenu />
    <div class="workspace">
      <Header />
      <main class="workspace-content">
        <router-view />
      </main>
      <footer class="workspace-footer">
        <span>集成 DevOps 工作台</span>
        <span>统一研发 · 持续交付 · 稳定运行</span>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import Header from '@/components/Header.vue'
import LeftMenu from '@/components/LeftMenu.vue'
</script>

<style scoped>
.app-shell { display: flex; width: 100%; height: 100%; min-height: 0; overflow: hidden; background: #f5f7fb; }
.workspace { display: flex; min-width: 0; min-height: 0; height: 100%; flex: 1; flex-direction: column; }
.workspace-content { width: 100%; min-height: 0; box-sizing: border-box; flex: 1; overflow-x: hidden; overflow-y: auto; padding: 27px 29px 23px; scrollbar-color: #c4cddd transparent; scrollbar-width: thin; }
.workspace-footer { display: flex; justify-content: space-between; padding: 13px 29px 17px; color: #a2abba; font-size: 9px; }
@media (max-width: 780px) {
  .workspace-content { padding: 20px 16px; }
  .workspace-footer { padding: 10px 16px 13px; }
}
</style>
