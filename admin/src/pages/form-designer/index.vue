<template>
  <section class="dv-page">
    <div class="dv-head">
      <div>
        <router-link class="dv-back" to="/dashboard/settings">
          <el-icon><ArrowLeft /></el-icon> 返回配置管理
        </router-link>
        <h1>表单模板配置器</h1>
        <p>拖拽控件即可定义应用登记、流水线参数等自定义表单，支持分组、数据源、显示联动规则、实时预览与版本发布。</p>
      </div>
      <div class="dv-head-actions">
        <el-select v-model="currentKey" class="tpl-select" @change="loadTemplate">
          <el-option
            v-for="item in templates"
            :key="item.key"
            :label="`${item.name} · v${item.version}`"
            :value="item.key"
          />
        </el-select>
        <el-tag :type="meta.status === 'published' ? 'success' : 'info'">{{ statusLabel }}</el-tag>
        <el-button @click="openVersions">版本历史</el-button>
        <el-button :icon="View" @click="openPreview">预览</el-button>
        <el-button @click="saveDraft">保存草稿</el-button>
        <el-button type="primary" @click="publishTemplate">发布</el-button>
      </div>
    </div>

    <div class="dv-card meta-row">
      <label>
        <span>模板名称</span>
        <el-input v-model="meta.name" size="small" />
      </label>
      <label>
        <span>作用范围</span>
        <el-select v-model="meta.scope" size="small" allow-create filterable>
          <el-option label="应用管理" value="application" />
          <el-option label="流水线管理" value="pipeline" />
          <el-option label="全局" value="global" />
        </el-select>
      </label>
      <label>
        <span>关联类型</span>
        <el-select v-model="meta.type" size="small" allow-create filterable>
          <el-option v-for="item in TYPES" :key="item" :label="item" :value="item" />
        </el-select>
      </label>
      <label>
        <span>栅格列数</span>
        <el-input-number v-model="meta.layout.columns" size="small" :min="1" :max="4" controls-position="right" />
      </label>
      <label>
        <span>标签宽度</span>
        <el-input-number v-model="meta.layout.labelWidth" size="small" :min="60" :max="200" :step="10" controls-position="right" />
      </label>
    </div>

    <div class="dv-designer">
      <aside class="dv-designer-panel left">
        <template v-for="group in PALETTE" :key="group.title">
          <div>
            <div class="dv-palette-title">{{ group.title }}</div>
            <div class="dv-palette-group">
              <div
                v-for="item in group.items"
                :key="item.type"
                class="dv-palette-item"
                draggable="true"
                @dragstart="onPaletteDrag(item.type, $event)"
                @click="appendField(item.type)"
              >
                <el-icon><component :is="item.icon" /></el-icon>{{ item.label }}
              </div>
            </div>
          </div>
        </template>
        <el-alert
          type="info"
          :closable="false"
          title="拖拽或点击左侧控件添加到画布；点击画布中的控件后在右侧编辑属性。"
        />
      </aside>

      <div class="dv-designer-canvas">
        <div class="dv-canvas-sheet">
          <p v-if="!schema.length" class="canvas-hint">把左侧控件拖到这里，开始设计表单模板</p>
          <template v-for="(field, index) in schema" :key="field.key">
            <div
              class="dv-canvas-drop"
              :class="{ hover: hoverSlot === slotId(null, index) }"
              @dragover.prevent="hoverSlot = slotId(null, index)"
              @dragleave="hoverSlot = ''"
              @drop="onDrop(null, index, $event)"
            >
              拖拽控件到此处
            </div>
            <div
              class="dv-canvas-field"
              :class="{ active: selectedKey === field.key }"
              draggable="true"
              @dragstart="onFieldDragStart(field, $event)"
              @click="selectedKey = field.key"
            >
              <div class="cf-head">
                <span class="cf-label">{{ field.label }}</span>
                <span class="cf-actions">
                  <el-button link @click.stop="move(field, -1)">上移</el-button>
                  <el-button link @click.stop="move(field, 1)">下移</el-button>
                  <el-button link @click.stop="duplicate(field)">复制</el-button>
                  <el-button link type="danger" @click.stop="remove(field)">删除</el-button>
                </span>
              </div>
              <div class="cf-body">
                <span class="cf-chip">{{ typeLabel(field.type) }}</span>
                <span class="cf-chip dv-mono">{{ field.key }}</span>
                <span class="cf-chip">占 {{ field.span ?? 1 }} 列</span>
                <span v-if="field.required" class="cf-chip required">必填</span>
              </div>

              <div v-if="field.type === 'group'" class="cf-children">
                <template v-for="(child, childIndex) in field.children ?? []" :key="child.key">
                  <div
                    class="dv-canvas-drop"
                    :class="{ hover: hoverSlot === slotId(field.key, childIndex) }"
                    @dragover.prevent="hoverSlot = slotId(field.key, childIndex)"
                    @dragleave="hoverSlot = ''"
                    @drop.stop="onDrop(field.key, childIndex, $event)"
                  >
                    拖入分组
                  </div>
                  <div
                    class="dv-canvas-field child"
                    :class="{ active: selectedKey === child.key }"
                    draggable="true"
                    @dragstart="onFieldDragStart(child, $event)"
                    @click.stop="selectedKey = child.key"
                  >
                    <div class="cf-head">
                      <span class="cf-label">{{ child.label }}</span>
                      <span class="cf-actions">
                        <el-button link @click.stop="move(child, -1)">上移</el-button>
                        <el-button link @click.stop="move(child, 1)">下移</el-button>
                        <el-button link type="danger" @click.stop="remove(child)">删除</el-button>
                      </span>
                    </div>
                    <div class="cf-body">
                      <span class="cf-chip">{{ typeLabel(child.type) }}</span>
                      <span class="cf-chip dv-mono">{{ child.key }}</span>
                    </div>
                  </div>
                </template>
                <div
                  class="dv-canvas-drop"
                  :class="{ hover: hoverSlot === slotId(field.key, (field.children ?? []).length) }"
                  @dragover.prevent="hoverSlot = slotId(field.key, (field.children ?? []).length)"
                  @dragleave="hoverSlot = ''"
                  @drop.stop="onDrop(field.key, (field.children ?? []).length, $event)"
                >
                  拖入分组
                </div>
              </div>
            </div>
          </template>
          <div
            class="dv-canvas-drop"
            :class="{ hover: hoverSlot === slotId(null, schema.length) }"
            @dragover.prevent="hoverSlot = slotId(null, schema.length)"
            @dragleave="hoverSlot = ''"
            @drop="onDrop(null, schema.length, $event)"
          >
            拖拽控件到此处（末尾）
          </div>
        </div>
      </div>

      <aside class="dv-designer-panel right">
        <div class="dv-palette-title">控件属性</div>
        <template v-if="hasSelection">
          <div class="dv-inspector-row">
            <span>字段标识</span>
            <el-input v-model="fieldKey" size="small" />
          </div>
          <div class="dv-inspector-row">
            <span>字段标题</span>
            <el-input v-model="fieldLabel" size="small" />
          </div>
          <div class="dv-inspector-row">
            <span>控件类型</span>
            <el-select v-model="fieldType" size="small">
              <el-option v-for="type in fieldTypes" :key="type" :label="typeLabel(type)" :value="type" />
            </el-select>
          </div>
          <div class="dv-inspector-row">
            <span>占位列数</span>
            <el-input-number v-model="fieldSpan" size="small" :min="1" :max="meta.layout.columns" controls-position="right" />
          </div>
          <div class="dv-inspector-row">
            <span>是否必填</span>
            <el-switch v-model="fieldRequired" />
          </div>
          <div class="dv-inspector-row">
            <span>占位提示</span>
            <el-input v-model="fieldPlaceholder" size="small" />
          </div>
          <div class="dv-inspector-row">
            <span>帮助说明</span>
            <el-input v-model="fieldHelp" size="small" />
          </div>
          <div v-if="fieldType !== 'switch' && fieldType !== 'group' && fieldType !== 'kv'" class="dv-inspector-row">
            <span>默认值</span>
            <el-input v-model="fieldDefault" size="small" />
          </div>

          <template v-if="fieldUseOptions">
            <div class="dv-inspector-row">
              <span>数据来源</span>
              <el-radio-group v-model="fieldKind" size="small">
                <el-radio value="static">静态</el-radio>
                <el-radio value="api">接口</el-radio>
              </el-radio-group>
            </div>
            <template v-if="fieldKind === 'static'">
              <div class="inspector-block">
                <span>选项（每行一个）</span>
                <el-input v-model="fieldOptions" type="textarea" :rows="5" size="small" placeholder="选项一&#10;选项二" />
              </div>
            </template>
            <template v-else>
              <div class="dv-inspector-row">
                <span>接口地址</span>
                <el-input v-model="fieldApiUrl" size="small" placeholder="/devops/applications" />
              </div>
              <div class="dv-inspector-row">
                <span>标签字段</span>
                <el-input v-model="fieldLabelField" size="small" />
              </div>
              <div class="dv-inspector-row">
                <span>取值字段</span>
                <el-input v-model="fieldValueField" size="small" />
              </div>
            </template>
          </template>
        </template>
        <el-empty v-else :image-size="60" description="请选择画布中的控件" />
      </aside>
    </div>

    <div class="dv-card">
      <div class="dv-card-head">
        <div>
          <h2>显示联动规则</h2>
          <p>当条件满足时显示列出的字段，否则自动隐藏；支持分组内字段（如 advanced.rollbackScript）。</p>
        </div>
        <el-button link type="primary" @click="addRule">新增规则</el-button>
      </div>
      <el-table :data="ruleRows" size="small">
        <el-table-column label="条件字段" width="220">
          <template #default="{ row }">
            <el-select v-model="row.field" size="small" placeholder="选择字段">
              <el-option v-for="item in fieldPaths" :key="item.path" :label="item.label" :value="item.path" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="运算符" width="120">
          <template #default="{ row }">
            <el-select v-model="row.op" size="small">
              <el-option v-for="item in OPERATORS" :key="item" :label="item" :value="item" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="比较值" width="180">
          <template #default="{ row }">
            <el-input v-model="row.value" size="small" placeholder="如 生产环境" />
          </template>
        </el-table-column>
        <el-table-column label="满足条件时显示以下字段">
          <template #default="{ row }">
            <el-select v-model="row.show" size="small" multiple collapse-tags placeholder="选择要显示的字段">
              <el-option v-for="item in fieldPaths" :key="item.path" :label="item.label" :value="item.path" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ $index }">
            <el-button link type="danger" @click="ruleRows.splice($index, 1)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!ruleRows.length" :image-size="64" description="暂无联动规则" />
    </div>

    <el-dialog v-model="previewVisible" title="表单预览" width="780px" top="6vh" destroy-on-close>
      <FormRenderer
        v-if="previewVisible"
        :schema="schema"
        :layout="meta.layout"
        :rules="backendRules"
        @change="onPreviewChange"
      />
      <template #footer>
        <el-button @click="previewVisible = false">关闭</el-button>
        <el-button type="primary" :disabled="!canSubmit" @click="submitPreview">
          {{ canSubmit ? '提交为表单实例' : '请先发布当前版本' }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="versionsVisible" title="版本历史" width="480px">
      <el-table :data="versions" size="small">
        <el-table-column label="版本" width="100">
          <template #default="{ row }">v{{ row.version }}</template>
        </el-table-column>
        <el-table-column prop="publishedAt" label="发布时间" />
        <el-table-column label="操作" width="90">
          <template #default="{ row }">
            <el-button link type="primary" @click="rollback(row.version)">回滚</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!versions.length" :image-size="70" description="还没有已发布的版本" />
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { ElAlert, ElButton, ElDialog, ElEmpty, ElIcon, ElInput, ElInputNumber, ElOption, ElRadio, ElRadioGroup, ElSelect, ElSwitch, ElTable, ElTableColumn, ElTag } from 'element-plus'
import 'element-plus/es/components/alert/style/css'
import 'element-plus/es/components/button/style/css'
import 'element-plus/es/components/dialog/style/css'
import 'element-plus/es/components/empty/style/css'
import 'element-plus/es/components/icon/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/input-number/style/css'
import 'element-plus/es/components/option/style/css'
import 'element-plus/es/components/radio/style/css'
import 'element-plus/es/components/radio-group/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/switch/style/css'
import 'element-plus/es/components/table/style/css'
import 'element-plus/es/components/table-column/style/css'
import 'element-plus/es/components/tag/style/css'
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, View } from '@element-plus/icons-vue'
import FormRenderer from '@/components/FormRenderer.vue'
import {
  createFormInstanceApi,
  getFormTemplateApi,
  listFormTemplatesApi,
  publishFormTemplateApi,
  rollbackFormTemplateApi,
  saveFormTemplateDraftApi,
  type FormField,
  type FormTemplate,
  type FormTemplateMeta,
} from '@/api/devops'

interface PaletteItem {
  type: string
  label: string
  icon: string
  span?: number
  options?: string[]
}

interface RuleRow {
  field: string
  op: string
  value: string
  show: string[]
}

const TYPES = ['python', 'node', 'java', 'html', 'pipeline']
const OPERATORS = ['===', '!==', '>', '<', '>=']

const PALETTE: { title: string; items: PaletteItem[] }[] = [
  {
    title: '基础控件',
    items: [
      { type: 'input', label: '单行文本', icon: 'EditPen' },
      { type: 'textarea', label: '多行文本', icon: 'Document', span: 2 },
      { type: 'number', label: '数字', icon: 'Odometer' },
      { type: 'select', label: '下拉选择', icon: 'ArrowDown', options: ['选项一', '选项二'] },
      { type: 'radio', label: '单选', icon: 'CircleCheck', options: ['选项一', '选项二'] },
      { type: 'checkbox', label: '多选', icon: 'Finished', options: ['选项一', '选项二'] },
      { type: 'switch', label: '开关', icon: 'SwitchButton' },
      { type: 'date', label: '日期', icon: 'Calendar' },
    ],
  },
  {
    title: '高级控件',
    items: [
      { type: 'code', label: '代码块', icon: 'Cpu', span: 2 },
      { type: 'kv', label: '键值对', icon: 'List', span: 2 },
      { type: 'static', label: '说明文字', icon: 'InfoFilled', span: 2 },
      { type: 'group', label: '分组', icon: 'Grid' },
    ],
  },
]

const TYPE_LABELS: Record<string, string> = {
  input: '单行文本',
  textarea: '多行文本',
  number: '数字',
  select: '下拉选择',
  radio: '单选',
  checkbox: '多选',
  switch: '开关',
  date: '日期',
  code: '代码块',
  kv: '键值对',
  static: '说明文字',
  group: '分组',
}

const EMPTY_FIELD: FormField = { key: '', label: '', type: 'input', span: 1 }

const templates = ref<FormTemplateMeta[]>([])
const currentKey = ref('')
const schema = ref<FormField[]>([])
const ruleRows = ref<RuleRow[]>([])
const versions = ref<{ version: number; publishedAt: string }[]>([])
const selectedKey = ref('')
const hoverSlot = ref('')
const previewVisible = ref(false)
const versionsVisible = ref(false)
const previewValues = ref<Record<string, unknown>>({})

const meta = reactive({
  name: '',
  scope: 'application',
  type: 'python',
  status: 'draft',
  version: 0,
  layout: { columns: 2, labelWidth: 110 },
})

let counter = 0

const newKey = (type: string) => {
  counter += 1
  return `${type}_${Date.now().toString(36).slice(-4)}_${counter}`
}

const slotId = (parent: string | null, index: number) => `${parent ?? 'root'}#${index}`
const typeLabel = (type: string) => TYPE_LABELS[type] ?? type
const fieldTypes = computed(() => Object.keys(TYPE_LABELS))

const findField = (key: string): FormField | null => {
  for (const item of schema.value) {
    if (item.key === key) return item
    const child = (item.children ?? []).find((candidate) => candidate.key === key)
    if (child) return child
  }
  return null
}

const listOf = (parent: string | null): FormField[] => {
  if (!parent) return schema.value
  const group = findField(parent)
  if (!group) return schema.value
  if (!group.children) group.children = []
  return group.children
}

const locate = (key: string): { list: FormField[]; index: number } | null => {
  for (let index = 0; index < schema.value.length; index += 1) {
    const item = schema.value[index]
    if (item.key === key) return { list: schema.value, index }
    const children = item.children ?? []
    const childIndex = children.findIndex((candidate) => candidate.key === key)
    if (childIndex >= 0) return { list: children, index: childIndex }
  }
  return null
}

const selectedField = computed<FormField>(() => findField(selectedKey.value) ?? EMPTY_FIELD)
const hasSelection = computed(() => Boolean(findField(selectedKey.value)))

const selectedSource = computed(() => {
  const field = selectedField.value
  if (!field.dataSource) field.dataSource = { kind: 'static', options: [] }
  return field.dataSource
})

const fieldKey = computed({ get: () => selectedField.value.key, set: (value: string) => { selectedField.value.key = value } })
const fieldLabel = computed({ get: () => selectedField.value.label, set: (value: string) => { selectedField.value.label = value } })
const fieldType = computed({ get: () => selectedField.value.type, set: (value: string) => { selectedField.value.type = value } })
const fieldSpan = computed({ get: () => selectedField.value.span ?? 1, set: (value: number) => { selectedField.value.span = value } })
const fieldRequired = computed({ get: () => Boolean(selectedField.value.required), set: (value: boolean) => { selectedField.value.required = value } })
const fieldPlaceholder = computed({ get: () => selectedField.value.placeholder ?? '', set: (value: string) => { selectedField.value.placeholder = value } })
const fieldHelp = computed({ get: () => selectedField.value.help ?? '', set: (value: string) => { selectedField.value.help = value } })
const fieldDefault = computed({
  get: () => (selectedField.value.default === undefined || selectedField.value.default === null ? '' : String(selectedField.value.default)),
  set: (value: string) => { selectedField.value.default = value },
})
const fieldUseOptions = computed(() => ['select', 'radio', 'checkbox'].includes(fieldType.value))
const fieldKind = computed({ get: () => selectedSource.value.kind, set: (value: 'static' | 'api') => { selectedSource.value.kind = value } })
const fieldOptions = computed({
  get: () => (selectedSource.value.options ?? []).join('\n'),
  set: (value: string) => { selectedSource.value.options = value.split('\n').map((item) => item.trim()).filter(Boolean) },
})
const fieldApiUrl = computed({ get: () => selectedSource.value.url ?? '', set: (value: string) => { selectedSource.value.url = value } })
const fieldLabelField = computed({ get: () => selectedSource.value.labelField ?? 'name', set: (value: string) => { selectedSource.value.labelField = value } })
const fieldValueField = computed({ get: () => selectedSource.value.valueField ?? 'id', set: (value: string) => { selectedSource.value.valueField = value } })

const fieldPaths = computed(() => {
  const out: { path: string; label: string }[] = []
  for (const item of schema.value) {
    out.push({ path: item.key, label: item.label })
    for (const child of item.children ?? []) {
      out.push({ path: `${item.key}.${child.key}`, label: `${item.label} / ${child.label}` })
    }
  }
  return out
})

const statusLabel = computed(() => (meta.status === 'published' ? '已发布' : '草稿'))

const formatRuleValue = (value: string) => (/^-?\d+(\.\d+)?$/.test(value) ? value : `'${value}'`)

const backendRules = computed(() =>
  ruleRows.value
    .filter((row) => row.field && row.show.length)
    .map((row) => ({ when: `${row.field} ${row.op} ${formatRuleValue(row.value)}`, then: { show: [...row.show] } })),
)

const makeField = (type: string): FormField => {
  const preset = PALETTE.flatMap((group) => group.items).find((item) => item.type === type)
  const field: FormField = {
    key: newKey(type),
    label: preset?.label ?? type,
    type,
    span: preset?.span ?? 1,
    required: false,
  }
  if (preset?.options) field.dataSource = { kind: 'static', options: [...preset.options] }
  if (type === 'kv' || type === 'checkbox') field.default = []
  if (type === 'static') field.default = '这里是说明文字'
  if (type === 'group') field.children = []
  return field
}

const appendField = (type: string) => {
  const field = makeField(type)
  schema.value.push(field)
  selectedKey.value = field.key
}

const onPaletteDrag = (type: string, event: DragEvent) => {
  event.dataTransfer?.setData('text/plain', `palette:${type}`)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}

const onFieldDragStart = (field: FormField, event: DragEvent) => {
  selectedKey.value = field.key
  event.dataTransfer?.setData('text/plain', `field:${field.key}`)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

const onDrop = (parent: string | null, index: number, event: DragEvent) => {
  event.preventDefault()
  hoverSlot.value = ''
  const payload = event.dataTransfer?.getData('text/plain') ?? ''
  if (payload.startsWith('palette:')) {
    const field = makeField(payload.slice('palette:'.length))
    listOf(parent).splice(index, 0, field)
    selectedKey.value = field.key
    return
  }
  if (!payload.startsWith('field:')) return
  const key = payload.slice('field:'.length)
  if (key === parent) return
  const located = locate(key)
  if (!located) return
  const field = located.list[located.index]
  if (field.type === 'group' && parent) {
    ElMessage.warning('分组控件不支持再嵌套分组')
    return
  }
  const target = listOf(parent)
  let position = index
  if (located.list === target && located.index < position) position -= 1
  located.list.splice(located.index, 1)
  target.splice(position, 0, field)
  selectedKey.value = key
}

const move = (field: FormField, offset: number) => {
  const located = locate(field.key)
  if (!located) return
  const position = located.index + offset
  if (position < 0 || position >= located.list.length) return
  const [item] = located.list.splice(located.index, 1)
  located.list.splice(position, 0, item)
}

const reassignKeys = (field: FormField) => {
  field.key = newKey(field.type)
  for (const child of field.children ?? []) reassignKeys(child)
}

const duplicate = (field: FormField) => {
  const located = locate(field.key)
  if (!located) return
  const copy = JSON.parse(JSON.stringify(field)) as FormField
  reassignKeys(copy)
  located.list.splice(located.index + 1, 0, copy)
  selectedKey.value = copy.key
}

const remove = (field: FormField) => {
  const located = locate(field.key)
  if (!located) return
  located.list.splice(located.index, 1)
  if (selectedKey.value === field.key) selectedKey.value = ''
}

const addRule = () => {
  ruleRows.value.push({ field: '', op: '===', value: '', show: [] })
}

const parseRules = (rules: FormTemplate['rules']) => {
  ruleRows.value = (rules ?? []).map((rule) => {
    const matched = rule.when.match(/^\s*([\w.]+)\s*(===|!==|==|!=|>=|<=|>|<)\s*(.+?)\s*$/)
    const show = Array.isArray(rule.then?.show) ? (rule.then.show as string[]) : []
    return {
      field: matched?.[1] ?? '',
      op: matched?.[2] ?? '===',
      value: (matched?.[3] ?? '').replace(/^['"]|['"]$/g, ''),
      show,
    }
  })
}

const revision = ref(0)
const loadedSnapshot = ref('')
const currentSnapshot = () => JSON.stringify([schema.value, backendRules.value, meta.name, meta.layout, meta.type, meta.scope])
const canSubmit = computed(() => meta.status === 'published' && loadedSnapshot.value === currentSnapshot())
const applyTemplate = (template: FormTemplate) => {
  schema.value = JSON.parse(JSON.stringify(template.schema ?? [])) as FormField[]
  versions.value = template.versions ?? []
  meta.name = template.meta.name
  meta.scope = template.meta.scope
  meta.type = template.meta.type ?? ''
  meta.status = template.meta.status
  revision.value = template.meta.revision ?? 0
  meta.version = template.meta.version
  meta.layout.columns = template.meta.layout?.columns ?? 2
  meta.layout.labelWidth = template.meta.layout?.labelWidth ?? 110
  parseRules(template.rules ?? [])
  loadedSnapshot.value = currentSnapshot()
  selectedKey.value = ''
}

const loadTemplate = async (key: string) => {
  try {
    const template = await getFormTemplateApi(key)
    if (currentKey.value === key) applyTemplate(template)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '模板加载失败')
  }
}

const loadTemplates = async () => {
  try {
    const data = await listFormTemplatesApi()
    templates.value = data.items
    if (!currentKey.value && data.items.length) {
      currentKey.value = data.items[0].key
      await loadTemplate(currentKey.value)
    }
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '模板列表加载失败')
  }
}

const saveDraft = async () => {
  if (!currentKey.value) return
  try {
    const key = currentKey.value
    const saved = await saveFormTemplateDraftApi(key, {
      revision: revision.value,
      schema: JSON.parse(JSON.stringify(schema.value)) as FormField[],
      rules: backendRules.value,
      meta: { name: meta.name, scope: meta.scope, type: meta.type, layout: { ...meta.layout } },
    })
    if (key !== currentKey.value) return false
    revision.value = saved.meta.revision ?? 0
    meta.status = 'draft'
    ElMessage.success('草稿已保存')
    await loadTemplates()
    return key === currentKey.value
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存失败')
    return false
  }
}

const publishTemplate = async () => {
  if (!currentKey.value) return
  try {
    if (!await saveDraft()) return
    const published = await publishFormTemplateApi(currentKey.value, revision.value)
    meta.version = published.version
    meta.status = published.status
    ElMessage.success(`已发布 v${published.version}`)
    await loadTemplates()
    await loadTemplate(currentKey.value)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布失败')
  }
}

const openVersions = async () => {
  if (!currentKey.value) return
  try {
    const template = await getFormTemplateApi(currentKey.value)
    versions.value = template.versions ?? []
    versionsVisible.value = true
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '版本读取失败')
  }
}

const rollback = async (version: number) => {
  try {
    await ElMessageBox.confirm(`确认回滚到 v${version}？当前草稿内容将被覆盖。`, '版本回滚', { type: 'warning' })
  } catch {
    return
  }
  try {
    await rollbackFormTemplateApi(currentKey.value, version)
    ElMessage.success(`已回滚到 v${version}`)
    await loadTemplate(currentKey.value)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '回滚失败')
  }
}

const openPreview = () => {
  previewValues.value = {}
  previewVisible.value = true
}

const onPreviewChange = (values: Record<string, unknown>) => {
  previewValues.value = values
}

const submitPreview = async () => {
  try {
    await createFormInstanceApi({ templateKey: currentKey.value, version: meta.version, values: { ...previewValues.value } })
    ElMessage.success('已提交为表单实例')
    previewVisible.value = false
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '提交失败')
  }
}

onMounted(loadTemplates)
</script>

<style scoped>
.tpl-select { width: 250px; }
.meta-row { display: flex; flex-wrap: wrap; gap: 16px 22px; }
.meta-row label { display: flex; flex-direction: column; gap: 6px; min-width: 150px; }
.meta-row label > span { color: #6b7889; font-size: 11px; }
.canvas-hint { margin: 0 0 10px; color: var(--dv-muted-2); font-size: 11px; text-align: center; }
.dv-canvas-field .cf-chip { display: inline-block; margin-right: 6px; padding: 1px 7px; border-radius: 5px; background: #f1f4f9; color: #6b7889; font-size: 10px; }
.dv-canvas-field .cf-chip.required { background: var(--dv-brand-soft); color: var(--dv-brand); }
.cf-children { margin-top: 10px; padding: 8px; border: 1px dashed var(--dv-border-strong); border-radius: 8px; background: #fbfcfe; }
.cf-children .dv-canvas-field.child { margin-bottom: 6px; background: #fff; }
.inspector-block { display: flex; flex-direction: column; gap: 6px; }
.inspector-block > span { color: #6b7889; font-size: 11px; }
</style>
