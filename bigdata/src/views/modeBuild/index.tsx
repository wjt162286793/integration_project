
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeftOutlined, CopyOutlined, DeleteOutlined, DownOutlined, EditOutlined, ExpandOutlined, EyeOutlined, PlusOutlined, StarFilled, StarOutlined } from '@ant-design/icons';
import { Button, Card, Dropdown, Empty, Input, MenuProps, Modal, Popconfirm, Space, Tag, message } from 'antd';
import { Graph } from '@antv/x6';
import { clearModelInstancesApi, copyModelToTargetApi, createModelApi, deleteModelApi, favoriteModelApi, modelListApi, updateModelMetaApi } from '@/api';
import './index.less'
import { saveGraphVersion } from './graphSession'
import FlowChat from './flowchat/index';
import Organization from './organization/index'
import Preview from './preview'

const typeMeta: Record<string, { title: string; description: string; color: string }> = {
  flow: { title: '流程图', description: '梳理业务步骤、状态流转和自动化任务。', color: '#1769ff' },
  organization: { title: '结构图', description: '编辑组织、层级和上下级关系。', color: '#16a673' },
  mind: { title: '思维导图', description: '围绕主题拆解分析维度和行动分支。', color: '#7a63eb' },
}

type ModelItem = { id: string; kind: string; name: string; type: string; isMine: boolean; isFavorite: boolean; updateAt: string }
type ModelScope = 'mine' | 'favorites' | 'all'

const Index: React.FC = () => {
  const [editor, setEditor] = useState<{ id?: string; type: string; title: string; readOnly: boolean } | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const [instances, setInstances] = useState<ModelItem[]>([])
  const [loading, setLoading] = useState(false)
  const [messageApi, contextHolder] = message.useMessage()
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const [renaming, setRenaming] = useState(false)
  const [clearing, setClearing] = useState(false)
  const [scope, setScope] = useState<ModelScope>('mine')
  const [favoriteLoading, setFavoriteLoading] = useState<string | null>(null)
  const [copying, setCopying] = useState(false)
  const [canvasRevision, setCanvasRevision] = useState(0)
  const editorGraph = useRef<Graph | null>(null)

  const kindFor = (type: string) => type === 'organization' ? 'org' : type
  const setEditorGraph = useCallback((graph: Graph | null) => {
    editorGraph.current = graph
  }, [])
  const refreshModels = useCallback(async () => {
    setLoading(true)
    try {
      const kinds = ['flow', 'org', 'mind']
      const responses = await Promise.all(kinds.map((kind) => modelListApi(kind)))
      const failed = responses.find((response) => response?.code !== 200)
      if (failed) throw new Error(failed.msg || '模型列表加载失败')
      setInstances(responses.flatMap((response) => response.data || []).map((item) => ({
        id: String(item.id),
        kind: item.kind,
        name: item.name || item.cname || '未命名模型',
        isMine: Boolean(item.is_mine),
        isFavorite: Boolean(item.is_favorite),
        updateAt: item.update_at || '',
        type: item.kind === 'org' ? 'organization' : item.kind,
      })).sort((left, right) => String(right.updateAt).localeCompare(String(left.updateAt))))
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '模型列表加载失败')
    } finally {
      setLoading(false)
    }
  }, [messageApi])
  useEffect(() => { void refreshModels() }, [refreshModels])

  const openEditor = async (type: string, title: string, id?: string, readOnly = false) => {
    if (id) {
      editorGraph.current = null
      setEditor({ type, title, id, readOnly })
      return
    }
    try {
      const response = await createModelApi(kindFor(type), { name: title })
      if (response?.code !== 200) throw new Error(response?.msg || '模型创建失败')
      await refreshModels()
      editorGraph.current = null
      setEditor({ type, title: response.data?.name || title, id: response.data?.id, readOnly: false })
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '模型创建失败')
    }
  }
  const removeModel = async (item: ModelItem) => {
    try {
      const response = await deleteModelApi(kindFor(item.type), { id: item.id })
      if (response?.code !== 200) throw new Error(response?.msg || '模型删除失败')
      messageApi.success('模型已删除')
      await refreshModels()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '模型删除失败')
    }
  }
  const toggleFavorite = async (item: ModelItem) => {
    const key = `${item.kind}:${item.id}`
    setFavoriteLoading(key)
    try {
      const favorite = !item.isFavorite
      const response = await favoriteModelApi(item.kind, { id: item.id, favorite })
      if (response?.code !== 200) throw new Error(response?.msg || '收藏状态更新失败')
      messageApi.success(favorite ? '已加入收藏' : '已取消收藏')
      await refreshModels()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '收藏状态更新失败')
    } finally {
      setFavoriteLoading(null)
    }
  }
  const copyFromModel = async (source: ModelItem) => {
    if (!editor?.id || !editor.type) return
    setCopying(true)
    try {
      const revision = await saveGraphVersion(editorGraph.current, kindFor(editor.type), editor.id)
      const response = await copyModelToTargetApi({
        source_kind: source.kind,
        source_id: source.id,
        target_kind: kindFor(editor.type),
        target_id: editor.id,
        target_revision: revision,
      })
      if (response?.code !== 200) throw new Error(response?.msg || '画布复制失败')
      messageApi.success(`已从「${source.name}」复制 ${response.data?.copied_cells ?? 0} 个图形元素`)
      setCanvasRevision((revision) => revision + 1)
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '画布复制失败')
    } finally {
      setCopying(false)
    }
  }
  const copySources = instances.filter((item) => !(item.kind === kindFor(editor?.type || '') && item.id === editor?.id))
  const copyMenuItems: MenuProps['items'] = copySources.map((item) => ({
    key: `${item.kind}:${item.id}`,
    label: `${item.name} · ${typeMeta[item.type]?.title || item.type}`,
  }))
  const copySourceMenu: MenuProps = {
    items: copyMenuItems,
    onClick: ({ key }) => {
      const source = copySources.find((item) => `${item.kind}:${item.id}` === key)
      if (source) void copyFromModel(source)
    },
  }
  const visibleInstances = instances.filter((item) => {
    if (scope === 'mine') return item.isMine
    if (scope === 'favorites') return item.isFavorite
    return true
  })
  const mineCount = instances.filter((item) => item.isMine).length
  const favoriteCount = instances.filter((item) => item.isFavorite).length
  const clearInstances = async () => {
    setClearing(true)
    try {
      const response = await clearModelInstancesApi()
      if (response?.code !== 200) throw new Error(response?.msg || '清空模型实例失败')
      messageApi.success(`已清空 ${response.data?.total ?? 0} 个模型实例`)
      await refreshModels()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '清空模型实例失败')
    } finally {
      setClearing(false)
    }
  }
  const openRename = () => {
    if (!editor?.id) return
    setRenameValue(editor.title)
    setRenameOpen(true)
  }
  const saveRename = async () => {
    const name = renameValue.trim()
    if (!editor?.id || !name) {
      messageApi.warning('模型名称不能为空')
      return
    }
    setRenaming(true)
    try {
      const response = await updateModelMetaApi(kindFor(editor.type), { id: editor.id, name, cname: name, ename: name })
      if (response?.code !== 200) throw new Error(response?.msg || '模型重命名失败')
      setEditor((current) => current ? { ...current, title: name } : current)
      setRenameOpen(false)
      messageApi.success('模型名称已更新')
      await refreshModels()
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '模型重命名失败')
    } finally {
      setRenaming(false)
    }
  }
  const renderEditor = () => {
    if (!editor) return null
    if (editor.type === 'flow') return <FlowChat key={canvasRevision} id={editor.id} readOnly={editor.readOnly} onGraphReady={setEditorGraph} />
    if (editor.type === 'organization') return <Organization key={canvasRevision} id={editor.id} readOnly={editor.readOnly} onGraphReady={setEditorGraph} />
    return <Preview key={canvasRevision} id={editor.id} title={editor.title} readOnly={editor.readOnly} type="mind" onGraphReady={setEditorGraph} />
  }

  if (editor) {
    return <div className={`model-editor-shell ${fullscreen ? 'model-editor-fullscreen' : ''}`}>
      {contextHolder}
      <div className="model-editor-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => { editorGraph.current = null; setEditor(null) }}>返回模型库</Button>
          <Tag color={typeMeta[editor.type]?.color}>{typeMeta[editor.type]?.title}</Tag>
          <strong>{editor.title}</strong>
          {!editor.readOnly && <Button type="link" icon={<EditOutlined />} onClick={openRename}>编辑名称</Button>}
        </Space>
        <Space>
          {!editor.readOnly && <Dropdown menu={copySourceMenu} trigger={['click']} disabled={!copySources.length || copying}>
            <Button icon={<CopyOutlined />} loading={copying} disabled={!copySources.length}>
              从其他画布复制 <DownOutlined />
            </Button>
          </Dropdown>}
          {!editor.readOnly && <Button icon={<ExpandOutlined />} onClick={() => setFullscreen((value) => !value)}>
            {fullscreen ? '退出全屏' : '画布全屏'}
          </Button>}
        </Space>
      </div>
      <div className="model-editor-content">{renderEditor()}</div>
      <Modal
        title="编辑模型名称"
        open={renameOpen}
        onCancel={() => setRenameOpen(false)}
        onOk={() => void saveRename()}
        confirmLoading={renaming}
        okText="保存"
        cancelText="取消"
      >
        <Input
          autoFocus
          maxLength={100}
          value={renameValue}
          placeholder="请输入模型名称"
          onChange={(event) => setRenameValue(event.target.value)}
          onPressEnter={() => void saveRename()}
        />
      </Modal>
    </div>
  }

  return <div className="model-library">{contextHolder}
    <div className="model-library-heading">
      <div><span className="eyebrow">MODEL STUDIO</span><h2>模型构建</h2><p>先选择图形类型，再查看已有实例或创建新的可编辑模型。</p></div>
    </div>
    <div className="model-type-grid">
      {Object.entries(typeMeta).map(([type, meta]) => <Card key={type} className="model-type-card" hoverable>
        <span className="model-type-icon" style={{ background: meta.color }}>{meta.title.slice(0, 1)}</span>
        <div><h3>{meta.title}</h3><p>{meta.description}</p></div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor(type, `新建${meta.title}`)}>新建模型</Button>
      </Card>)}
    </div>
    <Card className="model-instance-card" title={<Space className="model-library-scopes" size={8}>
      <strong>已构建实例</strong>
      <Tag color={scope === 'mine' ? 'blue' : undefined} onClick={() => setScope('mine')}>我的 {mineCount}</Tag>
      <Tag color={scope === 'favorites' ? 'gold' : undefined} onClick={() => setScope('favorites')}>收藏 {favoriteCount}</Tag>
      <Tag color={scope === 'all' ? 'purple' : undefined} onClick={() => setScope('all')}>全部 {instances.length}</Tag>
    </Space>} extra={<Space>
      <span className="muted">{visibleInstances.length} 个实例</span>
      <Popconfirm
        title="清空当前账号的全部模型实例？"
        description="此操作会删除流程图、结构图和思维导图实例，且无法撤销。"
        okText="确认清空"
        cancelText="取消"
        okButtonProps={{ danger: true, loading: clearing }}
        onConfirm={() => void clearInstances()}
      >
        <Button danger type="link" icon={<DeleteOutlined />} disabled={!mineCount} loading={clearing}>清空我的模型</Button>
      </Popconfirm>
    </Space>}>
      {visibleInstances.length ? <div className="model-instance-grid">{visibleInstances.map((item) => {
        const meta = typeMeta[item.type] || typeMeta.flow
        return <div className="model-instance-row" key={`${item.kind}:${item.id}`}>
          <span className="model-type-icon small" style={{ background: meta.color }}>{meta.title.slice(0, 1)}</span>
          <div className="model-instance-info"><strong>{item.name}</strong><span>{meta.title} · {item.isMine ? '我创建' : '其他用户创建'} · 可查看和收藏</span></div>
          <Space size={2}>
            <Button type="link" loading={favoriteLoading === `${item.kind}:${item.id}`} icon={item.isFavorite ? <StarFilled /> : <StarOutlined />} onClick={() => void toggleFavorite(item)} title={item.isFavorite ? '取消收藏' : '收藏'}>
              {item.isFavorite ? '取消收藏' : '收藏'}
            </Button>
            <Button type="link" icon={<EyeOutlined />} onClick={() => void openEditor(item.type, item.name, item.id, true)}>查看</Button>
            {item.isMine && <Button type="link" icon={<EditOutlined />} onClick={() => void openEditor(item.type, item.name, item.id, false)}>编辑</Button>}
            {item.isMine && <Popconfirm title="删除该模型及其图形数据？" onConfirm={() => void removeModel(item)}><Button type="link" danger icon={<DeleteOutlined />} /></Popconfirm>}
          </Space>
        </div>
      })}</div> : <Empty description={loading ? '模型列表加载中' : scope === 'favorites' ? '还没有收藏的模型' : '还没有模型实例'} />}
    </Card>
  </div>
}

export default Index;
