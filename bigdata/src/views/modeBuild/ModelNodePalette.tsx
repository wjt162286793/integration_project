import React from 'react'

export interface ModelPaletteItem {
  key: string
  label: string
  description?: string
  color: string
}

interface ModelNodePaletteProps {
  items: ModelPaletteItem[]
}

const ModelNodePalette: React.FC<ModelNodePaletteProps> = ({ items }) => (
  <aside className="model-node-palette">
    <div className="model-node-palette-heading">
      <strong>新增节点</strong>
      <span>拖到画布后填写信息</span>
    </div>
    <div className="model-node-palette-items">
      {items.map((item) => (
        <div
          className="model-node-palette-item"
          draggable
          key={item.key}
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'copy'
            event.dataTransfer.setData('application/x-model-node', item.key)
          }}
        >
          <span className="model-node-palette-shape" style={{ borderColor: item.color }} />
          <span className="model-node-palette-copy">
            <strong>{item.label}</strong>
            {item.description && <small>{item.description}</small>}
          </span>
        </div>
      ))}
    </div>
  </aside>
)

export default ModelNodePalette
