<template>
  <div class="micro-app-host">
    <WujieVue
      name="bigdata"
      :url="url"

      :sync="false"
      width="100%"
      height="100%"
      :alive="true"
      :props="wujieProps"
    ></WujieVue>
  </div>
</template>

<script lang="ts" setup>
import WujieVue from 'wujie-vue3'
import { createUiBridgeProps } from '@/ui-preferences'

import applications from '@/app-config'
const url = applications.find(app => app.name === 'bigdata')!.url

const wujieProps = createUiBridgeProps({
  getFileOrigin: () => window.location.origin,
  fetch: (url: string, options: RequestInit) => {
    return window.fetch(url, options);
  },
})
</script>

<style lang="less" scoped>
.micro-app-host {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
