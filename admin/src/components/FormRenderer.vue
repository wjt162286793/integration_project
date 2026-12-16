<template>
  <div class="fr-form">
    <div class="fr-grid" :style="gridStyle">
      <template v-for="field in rootFields" :key="field.key">
        <div v-if="field.type === 'group'" class="fr-group" :style="{ gridColumn: `span ${columns}` }">
          <button class="fr-group-head" type="button" @click="toggleGroup(field.key)">
            <el-icon><component :is="collapsed[field.key] ? ArrowRight : ArrowDown" /></el-icon>
            <span>{{ field.label }}</span>
          </button>
          <div v-show="!collapsed[field.key]" class="fr-grid" :style="gridStyle">
            <div
              v-for="child in visibleChildren(field)"
              :key="child.key"
              class="fr-item"
              :style="{ gridColumn: `span ${child.span ?? 1}` }"
            >
              <label class="fr-label">{{ child.label }}<i v-if="child.required">*</i></label>
              <FieldWidget :field="child" :model="model" :options="optionsOf(child)" @change="onChange" />
            </div>
          </div>
        </div>

        <div v-else class="fr-item" :style="{ gridColumn: `span ${field.span ?? 1}` }">
          <label class="fr-label" v-if="field.type !== 'static'">
            {{ field.label }}<i v-if="field.required">*</i>
          </label>
          <FieldWidget :field="field" :model="model" :options="optionsOf(field)" @change="onChange" />
          <div class="fr-help" v-if="field.help">{{ field.help }}</div>
        </div>
      </template>
    </div>
    <el-empty v-if="!rootFields.length" description="模板中还没有字段，可在左侧拖入控件" />
  </div>
</template>

<script setup lang="ts">
import { ElEmpty, ElIcon } from 'element-plus'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/icon/style/css'
import { computed, onMounted, reactive } from 'vue'
import { ArrowDown, ArrowRight } from '@element-plus/icons-vue'
import FieldWidget from './FieldWidget.vue'
import { listApplicationsApi, listSystemsApi, type FormField } from '@/api/devops'

const props = withDefaults(
  defineProps<{
    schema: FormField[]
    layout?: { columns: number; labelWidth: number }
    rules?: { when: string; then: Record<string, unknown> }[]
    initial?: Record<string, unknown>
  }>(),
  {
    layout: () => ({ columns: 2, labelWidth: 110 }),
    rules: () => [],
    initial: () => ({}),
  },
)

const emit = defineEmits<{ (event: 'change', values: Record<string, unknown>): void }>()

const model = reactive<Record<string, unknown>>({})
const collapsed = reactive<Record<string, boolean>>({})
const apiOptions = reactive<Record<string, { label: string; value: string }[]>>({})

const columns = computed(() => Math.max(1, props.layout.columns || 1))
const gridStyle = computed(() => ({ gridTemplateColumns: `repeat(${columns.value}, minmax(0, 1fr))` }))

const flatFields = computed(() => {
  const out: { field: FormField; path: string }[] = []
  for (const item of props.schema) {
    out.push({ field: item, path: item.key })
    for (const child of item.children ?? []) {
      out.push({ field: child, path: `${item.key}.${child.key}` })
    }
  }
  return out
})

const rootFields = computed(() =>
  props.schema
    .filter((item) => isVisible(item.key))
    .map((item) => {
      if (item.type !== 'group') return item
      return { ...item, children: (item.children ?? []).filter((child) => isVisible(`${item.key}.${child.key}`)) }
    }),
)

const optionsOf = (field: FormField) => {
  if (field.dataSource?.kind === 'static') return (field.dataSource.options ?? []).map((item) => ({ label: item, value: item }))
  return apiOptions[field.key] ?? []
}

const visibleChildren = (field: FormField) => field.children ?? []

const toggleGroup = (key: string) => {
  collapsed[key] = !collapsed[key]
}

const onChange = () => emit('change', { ...model })

interface ParsedRule {
  key: string
  op: string
  value: string | number | boolean
}

const parseWhen = (when: string): ParsedRule | null => {
  const matched = when.match(/^\s*([\w.]+)\s*(===|!==|==|!=|>=|<=|>|<)\s*(.+?)\s*$/)
  if (!matched) return null
  const raw = matched[3]
  let value: string | number | boolean = raw
  if (/^['"].*['"]$/.test(raw)) value = raw.slice(1, -1)
  else if (raw === 'true') value = true
  else if (raw === 'false') value = false
  else if (!Number.isNaN(Number(raw))) value = Number(raw)
  return { key: matched[1], op: matched[2], value }
}

const resolveValue = (key: string): unknown => {
  if (model[key] !== undefined) return model[key]
  const last = key.split('.').pop() ?? key
  return model[last]
}

const compare = (left: unknown, op: string, right: string | number | boolean): boolean => {
  const a = typeof right === 'number' ? Number(left) : left
  switch (op) {
    case '===':
    case '==':
      return a === right
    case '!==':
    case '!=':
      return a !== right
    case '>':
      return Number(a) > Number(right)
    case '<':
      return Number(a) < Number(right)
    case '>=':
      return Number(a) >= Number(right)
    case '<=':
      return Number(a) <= Number(right)
    default:
      return true
  }
}

const hiddenPaths = computed(() => {
  const hidden = new Set<string>()
  for (const rule of props.rules ?? []) {
    const parsed = parseWhen(rule.when)
    if (!parsed) continue
    if (compare(resolveValue(parsed.key), parsed.op, parsed.value)) continue
    const show = rule.then?.show
    if (Array.isArray(show)) show.forEach((item) => hidden.add(String(item)))
  }
  return hidden
})

const isVisible = (path: string) => {
  if (hiddenPaths.value.has(path)) return false
  const dot = path.lastIndexOf('.')
  if (dot > 0 && hiddenPaths.value.has(path.slice(0, dot))) return false
  return true
}

const defaultOf = (field: FormField): unknown => {
  if (field.type === 'kv' || field.type === 'checkbox') return []
  if (field.type === 'switch') return false
  if (field.type === 'date' || field.type === 'static') return ''
  return undefined
}

const buildOptions = (items: unknown[], labelField: string, valueField: string) =>
  items.map((item) => {
    const record = item as Record<string, unknown>
    return { label: String(record[labelField] ?? ''), value: String(record[valueField] ?? '') }
  })

const loadApiOptions = async () => {
  for (const { field } of flatFields.value) {
    const source = field.dataSource
    if (source?.kind !== 'api' || !source.url) continue
    try {
      const labelField: string = source.labelField || 'name'
      const valueField: string = source.valueField || 'id'
      if (source.url.includes('/devops/applications')) {
        const data = await listApplicationsApi()
        apiOptions[field.key] = buildOptions(data.items, labelField, valueField)
      } else if (source.url.includes('/devops/systems')) {
        const data = await listSystemsApi()
        apiOptions[field.key] = buildOptions(data.items, labelField, valueField)
      }
    } catch {
      apiOptions[field.key] = []
    }
  }
}

onMounted(async () => {
  for (const { field } of flatFields.value) {
    if (field.type === 'group') continue
    const value = field.default ?? defaultOf(field)
    if (value !== undefined) model[field.key] = value
  }
  Object.assign(model, props.initial ?? {})
  await loadApiOptions()
  onChange()
})

defineExpose({ model })
</script>

<style scoped>
.fr-form { width: 100%; }
.fr-grid { display: grid; gap: 14px 18px; align-items: start; }
.fr-item { min-width: 0; }
.fr-label { display: block; margin-bottom: 6px; color: #4a5568; font-size: 11px; font-weight: 600; }
.fr-label i { margin-left: 3px; color: #df6b5e; font-style: normal; }
.fr-help { margin-top: 5px; color: #9aa4b3; font-size: 10px; }
.fr-group { padding: 12px; border: 1px solid #e8edf4; border-radius: 10px; background: #fbfcfe; }
.fr-group-head { display: flex; width: 100%; align-items: center; gap: 7px; margin-bottom: 12px; padding: 0; border: 0; background: transparent; color: #33415a; font-size: 12px; font-weight: 650; cursor: pointer; }
.fr-group-head .el-icon { color: #7d899d; font-size: 12px; }
</style>
