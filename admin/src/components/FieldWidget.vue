<template>
  <el-input
    v-if="field.type === 'input'"
    :model-value="strValue"
    :placeholder="field.placeholder || `请输入${field.label}`"
    clearable
    @update:model-value="onUpdate"
  />
  <el-input
    v-else-if="field.type === 'textarea'"
    type="textarea"
    :rows="3"
    :model-value="strValue"
    :placeholder="field.placeholder || `请输入${field.label}`"
    @update:model-value="onUpdate"
  />
  <el-input
    v-else-if="field.type === 'code'"
    class="fr-mono"
    type="textarea"
    :rows="5"
    :model-value="strValue"
    :placeholder="field.placeholder || '在此粘贴脚本或配置内容'"
    @update:model-value="onUpdate"
  />
  <el-input-number
    v-else-if="field.type === 'number'"
    :model-value="numValue"
    controls-position="right"
    @update:model-value="onUpdate"
  />
  <el-select
    v-else-if="field.type === 'select'"
    class="fr-block"
    :model-value="strValue"
    :placeholder="field.placeholder || `请选择${field.label}`"
    clearable
    @update:model-value="onUpdate"
  >
    <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
  </el-select>
  <el-radio-group v-else-if="field.type === 'radio'" :model-value="strValue" @update:model-value="onUpdate">
    <el-radio v-for="item in options" :key="item.value" :value="item.value">{{ item.label }}</el-radio>
  </el-radio-group>
  <el-checkbox-group v-else-if="field.type === 'checkbox'" :model-value="arrayValue" @update:model-value="onUpdate">
    <el-checkbox v-for="item in options" :key="item.value" :value="item.value">{{ item.label }}</el-checkbox>
  </el-checkbox-group>
  <el-switch v-else-if="field.type === 'switch'" :model-value="boolValue" @update:model-value="onUpdate" />
  <el-date-picker
    v-else-if="field.type === 'date'"
    class="fr-block"
    type="date"
    value-format="YYYY-MM-DD"
    :model-value="strValue"
    :placeholder="field.placeholder || '选择日期'"
    @update:model-value="onUpdate"
  />
  <div v-else-if="field.type === 'kv'" class="fr-kv">
    <div v-for="(row, index) in kvValue" :key="index" class="fr-kv-row">
      <el-input :model-value="row.k" placeholder="键" @update:model-value="updateKv(index, 'k', $event)" />
      <el-input :model-value="row.v" placeholder="值" @update:model-value="updateKv(index, 'v', $event)" />
      <el-button link type="danger" @click="removeKv(index)">删除</el-button>
    </div>
    <el-button link type="primary" @click="addKv">+ 新增一项</el-button>
  </div>
  <el-alert
    v-else-if="field.type === 'static'"
    :title="strValue || field.label"
    type="info"
    show-icon
    :closable="false"
  />
  <el-input v-else :model-value="strValue" @update:model-value="onUpdate" />
</template>

<script setup lang="ts">
import { ElAlert, ElButton, ElCheckbox, ElCheckboxGroup, ElDatePicker, ElInput, ElInputNumber, ElOption, ElRadio, ElRadioGroup, ElSelect, ElSwitch } from 'element-plus'
import 'element-plus/es/components/alert/style/css'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/checkbox/style/css'
import 'element-plus/es/components/checkbox-group/style/css'
import 'element-plus/es/components/date-picker/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/input-number/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/radio/style/css'
import 'element-plus/es/components/radio-group/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/switch/style/css'
import { computed } from 'vue'
import type { FormField } from '@/api/devops'

interface KvRow {
  k: string
  v: string
}

const props = defineProps<{
  field: FormField
  model: Record<string, unknown>
  options: { label: string; value: string }[]
}>()

const emit = defineEmits<{ (event: 'change'): void }>()

const raw = computed(() => props.model[props.field.key])
const strValue = computed(() => (typeof raw.value === 'string' ? raw.value : ''))
const numValue = computed(() => (typeof raw.value === 'number' ? raw.value : 0))
const boolValue = computed(() => Boolean(raw.value))
const arrayValue = computed<string[]>(() => (Array.isArray(raw.value) ? (raw.value as string[]) : []))
const kvValue = computed<KvRow[]>(() => (Array.isArray(raw.value) ? (raw.value as KvRow[]) : []))

const onUpdate = (value: unknown) => {
  props.model[props.field.key] = value
  emit('change')
}

const addKv = () => {
  props.model[props.field.key] = [...kvValue.value, { k: '', v: '' }]
  emit('change')
}

const removeKv = (index: number) => {
  props.model[props.field.key] = kvValue.value.filter((_, position) => position !== index)
  emit('change')
}

const updateKv = (index: number, part: 'k' | 'v', value: string) => {
  props.model[props.field.key] = kvValue.value.map((row, position) =>
    position === index ? { ...row, [part]: value } : row,
  )
  emit('change')
}
</script>

<style scoped>
.fr-block { width: 100%; }
.fr-mono :deep(textarea) { font-family: 'JetBrains Mono', Consolas, monospace; font-size: 11px; }
.fr-kv { display: flex; flex-direction: column; gap: 8px; }
.fr-kv-row { display: grid; grid-template-columns: 1fr 1.4fr auto; gap: 8px; align-items: center; }
</style>
