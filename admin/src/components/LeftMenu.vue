<template>
  <aside class="sidebar">
    <router-link class="brand" to="/dashboard/overview">
      <div class="brand-symbol"><el-icon><Connection /></el-icon></div>
      <div class="brand-copy"><strong>集成 DevOps</strong><span>DELIVERY PLATFORM</span></div>
    </router-link>

    <div class="workspace-label"><span class="workspace-dot" />平台研发空间<el-icon><ArrowDown /></el-icon></div>

    <el-menu :default-active="route.path" class="side-menu" @select="navigate">
      <el-menu-item index="/dashboard/overview" class="overview-item" title="工作台概览">
        <el-icon><HomeFilled /></el-icon><span>工作台概览</span>
      </el-menu-item>
      <el-menu-item-group v-for="group in menuGroups" :key="group.title" :title="group.title">
        <el-menu-item v-for="item in group.items" :key="item.key" :index="item.path" :title="item.label">
          <el-icon><component :is="icons[item.key]" /></el-icon><span>{{ item.label }}</span>
        </el-menu-item>
      </el-menu-item-group>
    </el-menu>

    <div class="sidebar-bottom">
      <div class="help-card">
        <div class="help-icon"><el-icon><ChatDotRound /></el-icon></div>
        <strong>需要帮助？</strong>
        <span>查看平台使用指南</span>
        <el-icon class="help-arrow"><ArrowRight /></el-icon>
      </div>
      <div class="sidebar-version"><span>DevOps Console</span><span>v0.1.0</span></div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ElIcon, ElMenu, ElMenuItem, ElMenuItemGroup } from 'element-plus'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/menu/style/css'
import 'element-plus/es/components/menu-item/style/css'
import 'element-plus/es/components/menu-item-group/style/css'
import type { Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowDown,
  ArrowRight,
  Box,
  Calendar,
  ChatDotRound,
  CircleCheck,
  Connection,
  Document,
  Files,
  Grid,
  HomeFilled,
  Lock,
  Monitor,
  OfficeBuilding,
  Operation,
  Promotion,
  SetUp,
  Timer,
} from '@element-plus/icons-vue'
import { moduleGroups } from '@/data/moduleRegistry'

const route = useRoute()
const router = useRouter()
const menuGroups = moduleGroups
const icons: Record<string, Component> = {
  systems: Grid,
  applications: Box,
  repositories: Files,
  machines: Monitor,
  pipelines: Promotion,
  iterations: Calendar,
  testing: CircleCheck,
  orchestration: SetUp,
  tasks: Timer,
  departments: OfficeBuilding,
  logs: Document,
  permissions: Lock,
  settings: Operation,
}

const navigate = (path: string) => router.push(path)
</script>

<style scoped>
.sidebar { position: sticky; top: 0; display: flex; width: 236px; height: 100%; min-height: 0; flex: 0 0 236px; flex-direction: column; background: #111b2d; color: #d5dbea; }
.brand { display: flex; align-items: center; gap: 11px; height: 70px; padding: 0 20px; border-bottom: 1px solid rgb(255 255 255 / 6%); color: inherit; text-decoration: none; }
.brand-symbol { display: grid; width: 35px; height: 35px; place-items: center; border: 1px solid rgb(136 168 255 / 25%); border-radius: 10px; background: linear-gradient(145deg, #456fe0, #3458bd); color: #fff; font-size: 18px; box-shadow: 0 5px 15px rgb(36 75 170 / 28%); }
.brand-copy { display: flex; flex-direction: column; gap: 4px; }
.brand-copy strong { color: #f2f5fb; font-size: 14px; font-weight: 650; letter-spacing: .01em; }
.brand-copy span { color: #77859e; font-size: 8px; letter-spacing: .14em; }
.workspace-label { display: flex; align-items: center; gap: 8px; height: 42px; margin: 15px 13px 8px; padding: 0 10px; border: 1px solid rgb(255 255 255 / 7%); border-radius: 7px; color: #abb7ca; font-size: 10px; }
.workspace-label .el-icon { margin-left: auto; color: #708099; font-size: 11px; }
.workspace-dot { width: 7px; height: 7px; border-radius: 50%; background: #54c9a3; box-shadow: 0 0 0 3px rgb(84 201 163 / 10%); }
.side-menu { min-height: 0; flex: 1; overflow-y: auto; border: 0; background: transparent; scrollbar-color: rgb(194 208 229 / 45%) #111b2d; scrollbar-width: thin; }
.side-menu :deep(.el-menu-item-group__title) { height: 37px; padding: 17px 20px 7px; color: #74829a; font-size: 9px; line-height: 1; letter-spacing: .08em; }
.side-menu :deep(.el-menu-item) { height: 39px; margin: 2px 10px; padding: 0 11px !important; border-radius: 7px; color: #aab5c8; font-size: 11px; }
.side-menu :deep(.el-menu-item .el-icon) { margin-right: 10px; color: #8290a7; font-size: 15px; }
.side-menu :deep(.el-menu-item:hover) { background: rgb(255 255 255 / 5%); color: #eff3fa; }
.side-menu :deep(.el-menu-item:hover .el-icon) { color: #d5dff1; }
.side-menu :deep(.el-menu-item.is-active) { background: linear-gradient(90deg, rgb(74 113 218 / 27%), rgb(74 113 218 / 12%)); color: #fff; box-shadow: inset 2px 0 #7091f2; }
.side-menu :deep(.el-menu-item.is-active .el-icon) { color: #8caaff; }
.side-menu :deep(.overview-item) { margin-top: 2px; }
.sidebar-bottom { padding: 12px 13px 13px; }
.help-card { position: relative; display: flex; flex-direction: column; gap: 5px; padding: 13px 12px 12px 43px; border: 1px solid rgb(255 255 255 / 7%); border-radius: 8px; background: rgb(255 255 255 / 3%); }
.help-icon { position: absolute; top: 13px; left: 12px; color: #8aa6f0; font-size: 16px; }
.help-card strong { color: #dce3ef; font-size: 10px; font-weight: 550; }
.help-card > span { color: #78869d; font-size: 9px; }
.help-arrow { position: absolute; top: 21px; right: 11px; color: #718099; font-size: 11px; }
.sidebar-version { display: flex; justify-content: space-between; padding: 13px 2px 0; color: #66758d; font-size: 9px; }
@media (max-width: 780px) {
  .sidebar { width: 66px; flex-basis: 66px; }
  .brand { justify-content: center; padding: 0; }
  .brand-copy, .workspace-label, .side-menu :deep(.el-menu-item-group__title), .side-menu :deep(.el-menu-item span), .sidebar-bottom { display: none; }
  .side-menu :deep(.el-menu-item) { justify-content: center; margin: 4px 8px; padding: 0 !important; }
  .side-menu :deep(.el-menu-item .el-icon) { margin: 0; }
}
</style>
