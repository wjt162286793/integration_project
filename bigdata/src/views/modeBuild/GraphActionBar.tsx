import React, { ReactNode, useState } from 'react'
import { Button, message, Modal } from 'antd'
import { Graph } from '@antv/x6'
import './GraphActionBar.less'

export type ModelGraphType = 'flow' | 'organization' | 'mind'

interface GraphActionBarProps {
  graph: Graph | null
  onSave: () => void | Promise<void>
  readOnly?: boolean
  extraAction?: ReactNode
  modelType: ModelGraphType
}

const GraphActionBar: React.FC<GraphActionBarProps> = ({
  graph,
  onSave,
  readOnly = false,
  extraAction,
  modelType,
}) => {
  const [infoOpen, setInfoOpen] = useState(false)
  const [jsonText, setJsonText] = useState('')
  const [hintOpen, setHintOpen] = useState(false)

  const hints: Record<ModelGraphType, { title: string; steps: string[]; tip: string }> = {
    flow: {
      title: '流程图操作提示',
      steps: [
        '从左侧图例中按住需要的节点，拖到中间画布。',
        '将鼠标移到节点端口，按住并拖到另一个节点端口，即可建立流程连线。',
        '点击右侧“新增节点”可先填写节点信息，再创建通用流程节点。',
        '右键节点可修改名称、描述、状态及自定义信息；右键连线可移除连线。',
      ],
      tip: '可使用右侧节点操作按钮进行多选、复制、粘贴和移除，完成后点击“保存”。',
    },
    organization: {
      title: '结构图操作提示',
      steps: [
        '点击右侧“新增节点”，填写成员/部门名称及其他信息后创建结构节点。',
        '也可以在画布空白处右键并选择“新增成员”，然后填写节点信息。',
        '将鼠标移到节点边缘端口，按住并拖到目标节点端口，即可建立层级连线。',
        '右键已有节点可编辑名称、描述、状态及自定义信息；右键连线可移除。',
      ],
      tip: '拖动节点调整层级布局；使用右侧画布操作按钮保存、缩放或查看图形数据。',
    },
    mind: {
      title: '思维导图操作提示',
      steps: [
        '点击右侧“新增节点”，先填写主题、描述、状态和自定义信息。',
        '拖动节点调整分支布局；从节点端口拖到另一个节点端口即可建立分支连线。',
        '右键已有节点可修改信息和颜色；选中节点后可使用复制、粘贴或移除。',
      ],
      tip: '建议先创建中心主题，再逐步添加分支节点，完成后点击“保存”。',
    },
  }
  const hint = hints[modelType]

  const openGraphInfo = () => {
    if (!graph) {
      message.warning('图形尚未初始化')
      return
    }
    setJsonText(JSON.stringify(graph.toJSON(), null, 2))
    setInfoOpen(true)
  }

  const copyGraphInfo = async () => {
    let copied = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonText)
        copied = true
      }
    } catch {
      copied = false
    }
    if (!copied) {
      const textarea = document.createElement('textarea')
      textarea.value = jsonText
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        copied = document.execCommand('copy')
      } catch {
        copied = false
      } finally {
        textarea.remove()
      }
    }
    if (copied) {
      message.success('JSON 已复制')
    } else {
      message.error('复制失败，请检查浏览器剪贴板权限')
    }
  }

  const selectAll = () => {
    if (graph) graph.select(graph.getCells())
  }

  const copy = () => {
    if (!graph) return
    const cells = graph.getSelectedCells()
    if (cells.length) graph.copy(cells)
  }

  const cut = () => {
    if (!graph) return
    const cells = graph.getSelectedCells()
    if (cells.length) graph.cut(cells)
  }

  const paste = () => {
    if (!graph || graph.isClipboardEmpty()) return
    const cells = graph.paste({ offset: 32 })
    graph.cleanSelection()
    graph.select(cells)
  }

  const removeSelected = () => {
    const cells = graph?.getSelectedCells() || []
    if (cells.length) graph?.removeCells(cells)
  }

  const undo = () => {
    if (graph?.canUndo()) graph.undo()
  }

  const zoomIn = () => {
    if (graph && graph.zoom() < 1.5) graph.zoom(0.1)
  }

  const zoomOut = () => {
    if (graph && graph.zoom() > 0.5) graph.zoom(-0.1)
  }

  return <>
    <aside className="graph-action-bar">
      <Button className="graph-help-button" onClick={() => setHintOpen(true)}>操作提示</Button>
      {extraAction && <div className="graph-action-extra">{extraAction}</div>}
      {!readOnly && <>
        <h4>节点操作</h4>
        <div className="graph-action-group">
          <Button type="primary" size="small" disabled={!graph} onClick={selectAll}>全选</Button>
          <Button type="primary" size="small" disabled={!graph} onClick={copy}>复制</Button>
          <Button type="primary" size="small" disabled={!graph} onClick={cut}>剪切</Button>
          <Button type="primary" size="small" disabled={!graph} onClick={paste}>粘贴</Button>
          <Button type="primary" size="small" disabled={!graph} onClick={removeSelected}>移除</Button>
        </div>
      </>}

      <h4>画布操作</h4>
      <div className="graph-action-group">
        {!readOnly && <Button type="primary" size="small" disabled={!graph} onClick={undo}>回退</Button>}
        <Button type="primary" size="small" disabled={!graph} onClick={zoomIn}>放大</Button>
        <Button type="primary" size="small" disabled={!graph} onClick={zoomOut}>缩小</Button>
        {!readOnly && <Button type="primary" size="small" disabled={!graph} onClick={() => graph?.clearCells()}>清空</Button>}
        {!readOnly && <Button type="primary" size="small" disabled={!graph} onClick={() => void onSave()}>保存</Button>}
        <Button type="primary" size="small" disabled={!graph} onClick={openGraphInfo}>获取信息</Button>
      </div>
    </aside>

    <Modal
      title={hint.title}
      open={hintOpen}
      onCancel={() => setHintOpen(false)}
      footer={<Button type="primary" onClick={() => setHintOpen(false)}>知道了</Button>}
      destroyOnClose
    >
      <ol className="graph-help-steps">
        {hint.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      <p className="graph-help-tip">{hint.tip}</p>
    </Modal>

    <Modal
      title="图形 JSON 信息"
      open={infoOpen}
      onCancel={() => setInfoOpen(false)}
      footer={[
        <Button key="close" onClick={() => setInfoOpen(false)}>关闭</Button>,
        <Button key="copy" type="primary" onClick={() => void copyGraphInfo()}>复制 JSON</Button>,
      ]}
      width={760}
      destroyOnClose
    >
      <pre className="graph-json-code"><code>{jsonText}</code></pre>
    </Modal>
  </>
}

export default GraphActionBar
