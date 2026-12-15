<template>
  <div class="micro-app-host">
    <WujieVue
      name="devops"
      :url="url"

      :sync="false"
      width="100%"
      height="100%"
      :alive="true"
      :props="wujieProps"
    />
  </div>
</template>

<script setup lang="ts">
import WujieVue from 'wujie-vue3'
import { createUiBridgeProps } from '@/ui-preferences'

import applications from '@/app-config'
const url = applications.find(app => app.name === 'devops')!.url
const wujieProps = createUiBridgeProps({})
</script>

<style lang="less" scoped>
.micro-app-host {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
