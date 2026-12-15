export interface NodeConfig {
  label: string
  desc: string
  status: string
  color: string
  customFields: Record<string, string>
}

export const emptyConfig: NodeConfig = {
  label: '',
  desc: '',
  status: 'default',
  color: '#5F95FF',
  customFields: {},
}

export const emptyNodeConfig = (): NodeConfig => ({ ...emptyConfig, customFields: {} })

export const getNodeConfig = (node: import('@antv/x6').Cell, fallbackColor = '#5F95FF'): NodeConfig => {
  const data = node?.getData?.() || {}
  const label = data.label
    || node?.attr?.('name/text')
    || node?.attr?.('label/text')
    || node.prop('label')
    || ''
  return {
    label: String(label),
    desc: String(data.desc || ''),
    status: data.status || 'default',
    color: data.color || node?.attr?.('body/stroke') || fallbackColor,
    customFields: data.customFields && typeof data.customFields === 'object' ? data.customFields : {},
  }
}

