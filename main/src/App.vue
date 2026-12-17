

<template>
  <el-config-provider :locale="elementLocale">
    <div class="app-container">
      <router-view />
    </div>
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { ElConfigProvider } from 'element-plus'
import en from 'element-plus/es/locale/lang/en'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { getUiPreferences, subscribeUiPreferences } from '../../shared/ui-runtime'

const preferences = ref(getUiPreferences())
const elementLocale = computed(() => preferences.value.locale === 'en-US' ? en : zhCn)
const unsubscribe = subscribeUiPreferences((next) => { preferences.value = next })
onBeforeUnmount(unsubscribe)
</script>

<style scoped>
.app-container {
  width: 100%;
  min-height: 100vh;
  margin: 0 !important;
  padding: 0 !important;
}
</style>


