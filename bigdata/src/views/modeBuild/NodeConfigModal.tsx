import React, { useEffect, useState } from 'react'
import { Button, Input, message, Modal, Radio, Space } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'

export interface NodeConfig {
  label: string
  desc: string
  status: string
  color: string
  customFields: Record<string, string>
}

interface NodeConfigModalProps {
  open: boolean
  title?: string
  initialValue: NodeConfig
  onCancel: () => void
  onSave: (value: NodeConfig) => void
}

const emptyConfig: NodeConfig = {
  label: '',
  desc: '',
  status: 'default',
  color: '#5F95FF',
  customFields: {},
}

const NodeConfigModal: React.FC<NodeConfigModalProps> = ({
  open,
  title = '节点配置',
  initialValue,
  onCancel,
  onSave,
}) => {
  const [value, setValue] = useState<NodeConfig>(emptyConfig)
  const [customRows, setCustomRows] = useState<Array<{ key: string; value: string }>>([])
  const initialValueSnapshot = JSON.stringify(initialValue)

  useEffect(() => {
    if (!open) return
    const nextValue = { ...emptyConfig, ...(JSON.parse(initialValueSnapshot) as NodeConfig) }
    setValue(nextValue)
    setCustomRows(Object.entries(nextValue.customFields || {}).map(([key, fieldValue]) => ({ key, value: fieldValue })))
  }, [open, initialValueSnapshot])

  const save = () => {
    const label = value.label.trim()
    if (!label) {
      message.warning('节点名称不能为空')
      return
    }
    const customFields = customRows.reduce<Record<string, string>>((result, row) => {
      const key = row.key.trim()
      if (key) result[key] = row.value
      return result
    }, {})
    onSave({ ...value, label, desc: value.desc.trim(), customFields })
  }

  return <Modal
    title={title}
    open={open}
    onCancel={onCancel}
    onOk={save}
    okText="保存"
    cancelText="取消"
    destroyOnClose
  >
    <div className="shared-node-field">
      <label>节点名称 <span>*</span></label>
      <Input
        autoFocus
        maxLength={100}
        value={value.label}
        placeholder="请输入节点名称"
        onChange={(event) => setValue({ ...value, label: event.target.value })}
      />
    </div>
    <div className="shared-node-field">
      <label>节点描述</label>
      <Input.TextArea
        rows={3}
        maxLength={500}
        value={value.desc}
        placeholder="补充说明该节点的用途或处理内容"
        onChange={(event) => setValue({ ...value, desc: event.target.value })}
      />
    </div>
    <div className="shared-node-field">
      <label>节点状态</label>
      <Radio.Group
        optionType="button"
        buttonStyle="solid"
        value={value.status}
        options={[
          { value: 'default', label: '未开始' },
          { value: 'running', label: '进行中' },
          { value: 'success', label: '已完成' },
          { value: 'failed', label: '异常' },
        ]}
        onChange={(event) => setValue({ ...value, status: event.target.value })}
      />
    </div>
    <div className="shared-node-field">
      <label>节点颜色</label>
      <div className="shared-node-color">
        <Input type="color" value={value.color || '#5F95FF'} onChange={(event) => setValue({ ...value, color: event.target.value })} />
        <span>{value.color || '#5F95FF'}</span>
      </div>
    </div>
    <div className="shared-node-custom">
      <div className="shared-node-custom-heading">
        <strong>自定义信息</strong>
        <Button
          size="small"
          icon={<PlusOutlined />}
          onClick={() => setCustomRows([...customRows, { key: '', value: '' }])}
        >
          添加字段
        </Button>
      </div>
      {customRows.length === 0 && <div className="shared-node-custom-empty">可添加负责人、优先级、业务标识等信息。</div>}
      {customRows.map((row, index) => <Space key={index} className="shared-node-custom-row" align="start">
        <Input
          aria-label="自定义字段名称"
          placeholder="字段名称"
          value={row.key}
          onChange={(event) => setCustomRows(customRows.map((item, itemIndex) => itemIndex === index ? { ...item, key: event.target.value } : item))}
        />
        <Input
          aria-label="自定义字段内容"
          placeholder="字段内容"
          value={row.value}
          onChange={(event) => setCustomRows(customRows.map((item, itemIndex) => itemIndex === index ? { ...item, value: event.target.value } : item))}
        />
        <Button
          aria-label="删除自定义字段"
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={() => setCustomRows(customRows.filter((_, itemIndex) => itemIndex !== index))}
        />
      </Space>)}
    </div>
  </Modal>
}

export const emptyNodeConfig = (): NodeConfig => ({ ...emptyConfig, customFields: {} })

export const getNodeConfig = (node: any, fallbackColor = '#5F95FF'): NodeConfig => {
  const data = node?.getData?.() || {}
  const label = data.label
    || node?.attr?.('name/text')
    || node?.attr?.('label/text')
    || node?.getLabel?.()
    || ''
  return {
    label: String(label),
    desc: String(data.desc || ''),
    status: data.status || 'default',
    color: data.color || node?.attr?.('body/stroke') || fallbackColor,
    customFields: data.customFields && typeof data.customFields === 'object' ? data.customFields : {},
  }
}

export default NodeConfigModal
