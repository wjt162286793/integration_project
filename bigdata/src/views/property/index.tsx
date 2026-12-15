import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Card, Col, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Statistic, Table, Tag, message } from 'antd'
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons'
import { importAssetsApi, assetListApi, createAssetApi, removeAssetApi, updateAssetApi } from '@/api'
import './index.less'

import type { AssetRecord } from '@/api'

const emptyAsset: Omit<AssetRecord, 'id' | 'create_time' | 'update_time'> = { name: '', price: 0, source: '', tags: [], status: '应用中', type: '数据资产', category: '数据集', level: 1, liable_name: '', description: '' }

const readImportFile = async (file: File): Promise<Record<string, unknown>[]> => {
  const text = await file.text()
  if (file.name.toLowerCase().endsWith('.json')) {
    const parsed = JSON.parse(text)
    if (!Array.isArray(parsed)) throw new Error('JSON 文件内容必须是数组')
    return parsed
  }
  const rows: string[][] = []
  let row: string[] = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '"' && quoted && text[i + 1] === '"') { field += '"'; i++ }
    else if (ch === '"') quoted = !quoted
    else if (!quoted && ch === ',') { row.push(field.trim()); field = '' }
    else if (!quoted && (ch === '\r' || ch === '\n')) {
      if (row.length || field.trim()) rows.push([...row, field.trim()])
      row = []; field = ''
    } else field += ch
  }
  if (quoted) throw new Error('CSV 引号未闭合')
  if (row.length || field.trim()) rows.push([...row, field.trim()])
  const headers = rows.shift()
  if (!headers?.includes('name') || new Set(headers).size !== headers.length) throw new Error('请检查表头，需包含 name 且没有重复列')
  return rows.map((fields, index) => {
    if (fields.length !== headers.length) throw new Error('第 ' + (index + 1) + ' 条记录列数错误')
    return Object.fromEntries(fields.map((value, i) => [headers[i], value]))
  })
}

const Property: React.FC = () => {
  const [assets, setAssets] = useState<AssetRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState({ name: '', status: '全部', type: '全部' })
  const [editing, setEditing] = useState<AssetRecord | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [detail, setDetail] = useState<AssetRecord | null>(null)
  const [form] = Form.useForm()
  const [messageApi, contextHolder] = message.useMessage()
  const importRef = useRef<HTMLInputElement>(null)

  const refreshAssets = useCallback(async () => {
    setLoading(true)
    try {
      const response = await assetListApi()
      if (response?.code !== 200 || !Array.isArray(response.data)) throw new Error(response?.msg || '资产列表加载失败')
      setAssets(response.data.map((item) => ({
        ...item, id: String(item.id), tags: Array.isArray(item.tags) ? item.tags : [],
        create_time: item.create_time || '', update_time: item.update_time || '',
      })))
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '资产列表加载失败')
    } finally {
      setLoading(false)
    }
  }, [messageApi])

  useEffect(() => { void refreshAssets() }, [refreshAssets])

  const filteredAssets = useMemo(() => assets.filter((asset) => (
    asset.name.toLowerCase().includes(query.name.toLowerCase()) &&
    (query.status === '全部' || asset.status === query.status) &&
    (query.type === '全部' || asset.type === query.type)
  )), [assets, query])

  const openEditor = (asset?: AssetRecord) => {
    setEditing(asset || null)
    setEditorOpen(true)
    form.setFieldsValue(asset || emptyAsset)
  }

  const saveAsset = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      const response = editing ? await updateAssetApi(editing.id, values) : await createAssetApi(values)
      if (response?.code !== 200) throw new Error(response?.msg || '资产保存失败')
      messageApi.success(editing ? '资产信息已更新' : '资产已创建')
      await refreshAssets()
      setEditing(null)
      setEditorOpen(false)
      form.resetFields()
    } catch (error) {
      if (error && typeof error === 'object' && 'errorFields' in error) return
      messageApi.error((error instanceof Error && error.message) || '资产保存失败')
    } finally {
      setSaving(false)
    }
  }

  const removeAsset = async (id: string) => {
    try {
      const response = await removeAssetApi(id)
      if (response?.code !== 200) throw new Error(response?.msg || '删除失败')
      messageApi.success('资产已删除')
      await refreshAssets()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '删除失败')
    }
  }

  const toggleStatus = async (asset: AssetRecord) => {
    const status = asset.status === '已下架' ? '应用中' : '已下架'
    try {
      const response = await updateAssetApi(asset.id, { status })
      if (response?.code !== 200) throw new Error(response?.msg || '状态更新失败')
      messageApi.success(status === '已下架' ? '资产已下架' : '资产已重新上架')
      await refreshAssets()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '状态更新失败')
    }
  }

  const importAssets = async (file?: File) => {
    if (!file) return
    try {
      const records = await readImportFile(file)
      const result = await importAssetsApi(records.map(record => ({
        ...record, tags: Array.isArray(record.tags) ? record.tags : String(record.tags || '').split(/[|;]/).filter(Boolean),
      })))
      if (result.code !== 200) throw new Error(result.msg || '批量导入失败')
      await refreshAssets()
      messageApi.success('已处理 ' + result.data.processed + ' 项资产，重复批次自动跳过')
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '批量导入失败')
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  const columns = [
    { title: '资产名称', dataIndex: 'name', fixed: 'left' as const, width: 190, render: (value: string, record: AssetRecord) => <div className="asset-title"><span className="asset-avatar">{value.slice(0, 1)}</span><div><strong>{value} {record.demo && <Tag color="gold">演示</Tag>}</strong><small>{record.type}</small></div></div> },
    { title: '资产价值', dataIndex: 'price', render: (value: number) => `¥${value.toLocaleString()}` },
    { title: '归属部门', dataIndex: 'source' },
    { title: '分类', dataIndex: 'category', render: (value: string) => <Tag color="blue">{value}</Tag> },
    { title: '等级', dataIndex: 'level', render: (value: number) => <Tag color={value === 1 ? 'green' : value === 2 ? 'gold' : 'red'}>L{value}</Tag> },
    { title: '标签', dataIndex: 'tags', render: (tags: string[]) => <Space wrap size={[4, 4]}>{tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</Space> },
    { title: '状态', dataIndex: 'status', render: (value: string) => <span className={`status-dot ${value === '应用中' ? 'on' : value === '封闭中' ? 'pause' : 'off'}`}>{value}</span> },
    { title: '负责人', dataIndex: 'liable_name' },
    { title: '更新时间', dataIndex: 'update_time' },
    { title: '操作', fixed: 'right' as const, width: 190, render: (_: unknown, record: AssetRecord) => <Space size={4}><Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(record)}>查看</Button><Button type="link" icon={<EditOutlined />} onClick={() => openEditor(record)}>编辑</Button><Popconfirm title={record.status === '已下架' ? '确认重新上架？' : '确认下架？'} onConfirm={() => toggleStatus(record)}><Button type="link">{record.status === '已下架' ? '上架' : '下架'}</Button></Popconfirm><Popconfirm title="确认删除这条资产？" onConfirm={() => removeAsset(record.id)}><Button danger type="text" icon={<DeleteOutlined />} /></Popconfirm></Space> },
  ]

  return <div className="property-page">
    {contextHolder}
    <div className="page-heading"><div><span className="eyebrow">DATA ASSET CENTER</span><h2>数字资产</h2><p>统一管理企业数据、模型与数字化资源；带“演示”标识的目录项为初始化样例。</p></div><Space><input ref={importRef} type="file" accept=".json,.csv" hidden onChange={(event) => void importAssets(event.target.files?.[0])} /><Button icon={<UploadOutlined />} onClick={() => importRef.current?.click()}>批量导入</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor()}>新增资产</Button></Space></div>
    <Row gutter={16} className="property-stats"><Col xs={24} sm={8}><Card><Statistic title="资产总数" value={assets.length} suffix="项" /></Card></Col><Col xs={24} sm={8}><Card><Statistic title="应用中" value={assets.filter((item) => item.status === '应用中').length} suffix="项" valueStyle={{ color: '#16a673' }} /></Card></Col><Col xs={24} sm={8}><Card><Statistic title="资产总价值" value={assets.reduce((sum, item) => sum + item.price, 0)} prefix="¥" precision={0} /></Card></Col></Row>
    <Card className="property-card">
      <div className="searchBox"><Input allowClear prefix={<SearchOutlined />} placeholder="搜索资产名称" value={query.name} onChange={(event) => setQuery({ ...query, name: event.target.value })} /><Select value={query.type} onChange={(value) => setQuery({ ...query, type: value })} options={['全部', '数据资产', 'AI资产', '虚拟资产'].map((value) => ({ label: value === '全部' ? '全部类型' : value, value }))} /><Select value={query.status} onChange={(value) => setQuery({ ...query, status: value })} options={['全部', '应用中', '封闭中', '已下架'].map((value) => ({ label: value === '全部' ? '全部状态' : value, value }))} /><Button onClick={() => setQuery({ name: '', type: '全部', status: '全部' })}>重置</Button><span className="result-count">共 {filteredAssets.length} 项资产</span></div>
      <Table rowKey="id" columns={columns} dataSource={filteredAssets} loading={loading} scroll={{ x: 1200 }} pagination={{ defaultPageSize: 10, pageSizeOptions: ['10', '20', '50'], showSizeChanger: true, showTotal: (total) => `共 ${total} 项` }} />
    </Card>
    <Drawer title="资产详情" open={Boolean(detail)} onClose={() => setDetail(null)} width={440}>{detail && <div className="asset-detail"><div className="detail-banner"><span className="asset-avatar large">{detail.name.slice(0, 1)}</span><div><h3>{detail.name}</h3><Tag color="blue">{detail.type}</Tag></div></div><dl><dt>资产描述</dt><dd>{detail.description}</dd><dt>资产价值</dt><dd>¥{detail.price.toLocaleString()}</dd><dt>归属部门</dt><dd>{detail.source}</dd><dt>负责人</dt><dd>{detail.liable_name}</dd><dt>创建时间</dt><dd>{detail.create_time}</dd><dt>更新时间</dt><dd>{detail.update_time}</dd></dl></div>}</Drawer>
    <Modal title={editing ? '编辑数字资产' : '新增数字资产'} open={editorOpen} onCancel={() => { setEditing(null); setEditorOpen(false); form.resetFields() }} onOk={saveAsset} confirmLoading={saving} okText="保存" cancelText="取消" destroyOnClose><Form form={form} layout="vertical" initialValues={emptyAsset}><Row gutter={16}><Col span={12}><Form.Item name="name" label="资产名称" rules={[{ required: true, message: '请输入资产名称' }]}><Input placeholder="如：用户画像标签库" /></Form.Item></Col><Col span={12}><Form.Item name="type" label="资产类型"><Select options={['数据资产', 'AI资产', '虚拟资产'].map((value) => ({ label: value, value }))} /></Form.Item></Col></Row><Row gutter={16}><Col span={12}><Form.Item name="price" label="资产价值"><InputNumber min={0} precision={0} style={{ width: '100%' }} /></Form.Item></Col><Col span={12}><Form.Item name="level" label="资产等级"><Select options={[1, 2, 3].map((value) => ({ label: `L${value}`, value }))} /></Form.Item></Col></Row><Form.Item name="category" label="资产分类"><Input /></Form.Item><Form.Item name="source" label="归属部门"><Input /></Form.Item><Form.Item name="liable_name" label="负责人"><Input /></Form.Item><Form.Item name="tags" label="标签"><Select mode="tags" placeholder="输入后回车添加标签" /></Form.Item><Form.Item name="description" label="资产描述"><Input.TextArea rows={4} /></Form.Item></Form></Modal>
  </div>
}

export default Property
