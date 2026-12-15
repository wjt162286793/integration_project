import React, { useEffect, useRef, useState } from 'react'
import { Button, Card, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { Graph, Shape, Node } from '@antv/x6'
import { Selection } from '@antv/x6-plugin-selection'
import { Clipboard } from '@antv/x6-plugin-clipboard'
import { History } from '@antv/x6-plugin-history'
import { modelDetailApi } from '@/api'
import { markLoaded, saveGraphVersion } from './graphSession'
import GraphActionBar from './GraphActionBar'
import NodeConfigModal from './NodeConfigModal'
import { emptyNodeConfig, getNodeConfig, NodeConfig } from './nodeConfig'
import ModelNodePalette from './ModelNodePalette'
import { createGraphCellId } from './graphUtils'
import './preview.less'

type PreviewType = 'mind'

const paletteItems = [
  { key: 'mind-node', label: '主题节点', description: '主题或分析分支', color: '#7a63eb' },
]

const previewNodePorts = {
  groups: {
    top: {
      position: 'top',
      attrs: {
        circle: {
          r: 3,
          magnet: true,
          stroke: '#9aa9bd',
          strokeWidth: 1.2,
          fill: '#fff',
        },
      },
    },
    right: {
      position: 'right',
      attrs: {
        circle: {
          r: 3,
          magnet: true,
          stroke: '#9aa9bd',
          strokeWidth: 1.2,
          fill: '#fff',
        },
      },
    },
    bottom: {
      position: 'bottom',
      attrs: {
        circle: {
          r: 3,
          magnet: true,
          stroke: '#9aa9bd',
          strokeWidth: 1.2,
          fill: '#fff',
        },
      },
    },
    left: {
      position: 'left',
      attrs: {
        circle: {
          r: 3,
          magnet: true,
          stroke: '#9aa9bd',
          strokeWidth: 1.2,
          fill: '#fff',
        },
      },
    },
  },
  items: [
    { group: 'top' },
    { group: 'right' },
    { group: 'bottom' },
    { group: 'left' },
  ],
}

const Preview: React.FC<{
  type: PreviewType
  id?: string
  title?: string
  readOnly?: boolean
  onGraphReady?: (graph: Graph | null) => void
}> = ({ type, id, title: providedTitle, readOnly = false, onGraphReady }) => {
  const [messageApi, contextHolder] = message.useMessage()
  const title = providedTitle || '用户画像分析'
  const containerRef = useRef<HTMLDivElement>(null)
  const graphRef = useRef<Graph | null>(null)
  const [graphInstance, setGraphInstance] = useState<Graph | null>(null)
  const [selectedNode, setSelectedNode] = useState<Node | null>(null)
  const [nodeModalOpen, setNodeModalOpen] = useState(false)
  const [newNodePosition, setNewNodePosition] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const graph = new Graph({
      container,
      grid: { size: 10, visible: true },
      interacting: !readOnly,
      panning: !readOnly,
      mousewheel: { enabled: !readOnly, modifiers: ['ctrl', 'meta'] },
      connecting: {
        allowBlank: false,
        snap: { radius: 20 },
        allowMulti: true,
        createEdge: () => new Shape.Edge({ id: createGraphCellId(), attrs: { line: { stroke: '#9bb0ce', strokeWidth: 2, targetMarker: 'block' } } }),
      },
    })
    if (!readOnly) {
      graph
        .use(new Selection({ rubberband: true, showNodeSelectionBox: true }))
        .use(new Clipboard())
        .use(new History())
    }

    let handleNativeContextMenu: ((event: MouseEvent) => void) | null = null
    if (!readOnly) {
      graph.on('node:contextmenu', ({ node: currentNode, e }) => {
        e.preventDefault()
        setSelectedNode(currentNode)
        setNodeModalOpen(true)
      })
      handleNativeContextMenu = (event: MouseEvent) => {
        const target = event.target as Element | null
        const cellElement = target?.closest?.('[data-cell-id]')
        const cellId = cellElement?.getAttribute('data-cell-id')
        const currentNode = cellId ? graph.getCellById(cellId) : null
        if (currentNode?.isNode()) {
          event.preventDefault()
          setSelectedNode(currentNode)
          setNodeModalOpen(true)
        }
      }
      container.addEventListener('contextmenu', handleNativeContextMenu)
    }
    graphRef.current = graph
    setGraphInstance(graph)
    if (id) {
      const modelKind = type
      modelDetailApi(modelKind, id).then((response) => {
        if (response?.code !== 200) throw new Error(response?.msg || '模型加载失败')
        const saved = response.data?.graph_json
        if (saved && graphRef.current === graph) {
          graph.fromJSON(saved)
          markLoaded(graph, id, response.data.revision)
          onGraphReady?.(graph)
        }
      }).catch((error: unknown) => messageApi.error((error instanceof Error && error.message) || '模型加载失败'))
    }
    return () => {
      if (handleNativeContextMenu) container.removeEventListener('contextmenu', handleNativeContextMenu)
      onGraphReady?.(null)
      graph.dispose()
      graphRef.current = null
    }
  }, [id, type, readOnly, onGraphReady, messageApi])

  const saveDraft = async () => {
    if (!id || !graphRef.current) {
      messageApi.error('模型尚未创建，请返回模型库重新打开')
      return
    }
    try {
      await saveGraphVersion(graphRef.current, type, id)
      messageApi.success('图形草稿已保存')
    } catch (error) {
      messageApi.error((error instanceof Error && error.message) || '模型保存失败')
    }
  }

  const addNode = () => {
    setSelectedNode(null)
    setNewNodePosition(null)
    setNodeModalOpen(true)
  }

  const dropPaletteNode = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (event.dataTransfer.getData('application/x-model-node') !== 'mind-node' || !graphRef.current) return
    const position = graphRef.current.clientToLocal(event.clientX, event.clientY)
    setNewNodePosition({ x: position.x, y: position.y })
    setSelectedNode(null)
    setNodeModalOpen(true)
  }

  const saveNode = (nodeData: NodeConfig) => {
    if (selectedNode) {
      selectedNode.attr('label/text', nodeData.label)
      selectedNode.setData({ ...selectedNode.getData(), ...nodeData })
      selectedNode.setAttrs({ body: { stroke: nodeData.color }, label: { fill: '#243247' } })
    } else if (graphRef.current) {
      const index = graphRef.current.getNodes().length
      graphRef.current.addNode({
        id: createGraphCellId(),
        x: newNodePosition?.x ?? (300 + (index % 4) * 180),
        y: newNodePosition?.y ?? (140 + Math.floor(index / 4) * 100),
        width: 150,
        height: 54,
        shape: 'rect',
        label: nodeData.label,
        ports: previewNodePorts,
        data: nodeData,
        attrs: { body: { fill: '#fff', stroke: nodeData.color, strokeWidth: 2, rx: 12, ry: 12 }, label: { fill: '#243247', fontSize: 14, fontWeight: 600 } },
      })
    }
    setSelectedNode(null)
    setNewNodePosition(null)
    setNodeModalOpen(false)
  }

  return <div className="preview-editor">{contextHolder}
    {!readOnly && <ModelNodePalette items={paletteItems} />}
    <div className="preview-main">
      <div className="preview-toolbar">
        <div>
          <span className="preview-type-label">思维导图</span>
          <strong>{title}</strong>
          <span className="preview-hint">{readOnly ? '查看模式' : '拖动节点排布分支，右键节点可编辑信息'}</span>
        </div>
      </div>
      <div
        ref={containerRef}
        className="x6-preview-canvas"
        onDragOver={readOnly ? undefined : (event) => event.preventDefault()}
        onDrop={readOnly ? undefined : dropPaletteNode}
      />
      <Card className="preview-info">
        <span>{readOnly ? '当前为只读查看模式' : '图形可编辑 · 支持拖拽、连线、右键配置名称、状态和颜色'}</span>
      </Card>
    </div>
    <GraphActionBar
      graph={graphInstance}
      onSave={saveDraft}
      readOnly={readOnly}
      modelType="mind"
      extraAction={!readOnly && <Button type="primary" size="small" icon={<PlusOutlined />} onClick={addNode}>添加节点</Button>}
    />
    {!readOnly && <NodeConfigModal
      open={nodeModalOpen}
      title={selectedNode ? '编辑思维节点' : '新增思维节点'}
      initialValue={selectedNode ? getNodeConfig(selectedNode, '#7a63eb') : { ...emptyNodeConfig(), label: '新节点', color: '#7a63eb' }}
      onCancel={() => { setNodeModalOpen(false); setSelectedNode(null); setNewNodePosition(null); }}
      onSave={saveNode}
    />}
  </div>
}
export default Preview
