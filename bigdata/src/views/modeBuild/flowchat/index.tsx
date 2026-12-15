import React, { useEffect, useState,useContext } from "react";
import { Graph, Shape, Cell, Node, Edge } from "@antv/x6";
import { Stencil } from "@antv/x6-plugin-stencil";
import { Transform } from "@antv/x6-plugin-transform";
import { Selection } from "@antv/x6-plugin-selection";
import { Snapline } from "@antv/x6-plugin-snapline";
import { Keyboard } from "@antv/x6-plugin-keyboard";
import { Clipboard } from "@antv/x6-plugin-clipboard";
import { History } from "@antv/x6-plugin-history";
import { Button, message } from "antd";
import { modelDetailApi } from '@/api'
import { markLoaded, saveGraphVersion } from '../graphSession'
import {
  createStencilHandler,
  addNodeHandler,
  addEdgeHandler,
  contextmenuNodeHandler,
} from "./func";
import "./index.less";
import { GlobalContext } from '@/global/context';
import GraphActionBar from '../GraphActionBar';
import NodeConfigModal from '../NodeConfigModal'
import { emptyNodeConfig, getNodeConfig, NodeConfig } from '../nodeConfig';
import { createGraphCellId, isGraphCellId } from '../graphUtils';

interface X6EditorProps {
  id?: string;
  readOnly?: boolean;
  onGraphReady?: (graph: Graph | null) => void;
}

const X6Editor: React.FC<X6EditorProps> = ({ id, readOnly = false, onGraphReady }) => {
  const [graphInstance, setGraphInstance] = useState<Graph | null>(null);
  const [selectNode, setSelectNode] = useState<Node | null>(null);
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
  const [nodeMenuVisible, setNodeMenuVisible] = useState(false);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null)
  const [edgeMenuVisible, setEdgeMenuVisible] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // 初始化图形实例
  const initStencil = (graph: Graph) => {
    const stencilContainer = document.getElementById("stencil");
    if (!stencilContainer) return;

    const { stencil, list1, list2, list3 } = createStencilHandler(
      Stencil,
      stencilContainer,
      graph,
      Graph
    );
    stencil.load(list1, "group1");
    stencil.load(list2, "group2");
    stencil.load(list3, "group3");
  };

  // 加载数据
  const drawData = (graph: Graph, data?: Cell.Properties[]) => {
    if (!data || data.length === 0) {
      graph.clearCells();
      return;
    }

    const cells: Cell[] = data.map(item => {
      if (item.shape === "edge") return graph.createEdge(item)
      const node = graph.createNode(item)
      const groups = new Set(node.getPorts().map((port) => port.group))
      ;['top', 'right', 'bottom', 'left'].forEach((group) => {
        if (!groups.has(group)) node.addPort({ id: `${group}-${node.id}`, group })
      })
      return node
    });
    graph.resetCells(cells);

  };

  // 初始化效果
  useEffect(() => {
    const initGraph = (): Graph => {
      const graph = new Graph({
        container: document.getElementById("graph-container")!,
        autoResize: true,
        grid: true,
        interacting: !readOnly,
        mousewheel: {
          enabled: !readOnly,
          zoomAtMousePosition: true,
          modifiers: "ctrl",
          minScale: 0.5,
          maxScale: 3,
        },
        connecting: {
          router: "manhattan",
          connector: {
            name: "rounded",
            args: { radius: 8 },
          },
          anchor: "center",
          connectionPoint: "anchor",
          allowBlank: false,
          snap: { radius: 20 },
          createEdge() {
            return new Shape.Edge({
              id: createGraphCellId(),
              attrs: {
                line: {
                  stroke: "#A2B1C3",
                  strokeWidth: 2,
                  targetMarker: {
                    name: "block",
                    width: 12,
                    height: 8,
                  },
                },
              },
              zIndex: 0,
            });
          },
          validateConnection: ({ sourceCell, targetCell }) => {
            if (!sourceCell || !targetCell) return false
            const sourceShape = sourceCell.shape;
            const targetShape = targetCell.shape;
            return !(sourceShape === 'end-rect' || targetShape === 'start-rect');
          }
        },
        highlighting: {
          magnetAdsorbed: {
            name: "stroke",
            args: {
              attrs: {
                fill: "#5F95FF",
                stroke: "#5F95FF",
              },
            },
          },
        },
      });

      // 注册插件
      if (!readOnly) {
        graph
          .use(new Transform({ resizing: true, rotating: true }))
          .use(new Selection({ rubberband: true, showNodeSelectionBox: true }))
          .use(new Snapline())
          .use(new Keyboard())
          .use(new Clipboard())
          .use(new History());
      }

      return graph;
    };

    // 初始化图例
    if (typeof window === 'undefined') return;

    const graph = initGraph();
    if (!readOnly) initStencil(graph);

    // 注册事件
    const graphContainer = document.getElementById("graph-container");
    let handleNativeContextMenu: ((event: MouseEvent) => void) | null = null;
    if (!readOnly) {
      graph.on("node:added", ({ node }) => {
        if (!isGraphCellId(node.id)) {
          graph.updateCellId(node, createGraphCellId());
          return;
        }
        addNodeHandler({ node });
      });
      graph.on("edge:added", ({ edge }) => {
        if (!isGraphCellId(edge.id)) {
          graph.updateCellId(edge, createGraphCellId());
          return;
        }
        addEdgeHandler({ edge });
      });
      graph.on("node:contextmenu", (event) => {
        setEdgeMenuVisible(false)
        contextmenuNodeHandler(event, setSelectNode, setNodeMenuVisible, setMenuPosition)
      });
      graph.on("edge:contextmenu", (event) => {
        setSelectedEdge(event.edge)
        setNodeMenuVisible(false)
        setEdgeMenuVisible(true)
        setMenuPosition({ x: event.e.clientX, y: event.e.clientY })
      });
      handleNativeContextMenu = (event: MouseEvent) => {
        const target = event.target as Element | null;
        const cellElement = target?.closest?.("[data-cell-id]");
        const cellId = cellElement?.getAttribute("data-cell-id");
        const cell = cellId ? graph.getCellById(cellId) : null;
        if (cell?.isNode()) {
          event.preventDefault();
          setEdgeMenuVisible(false);
          contextmenuNodeHandler({ node: cell, e: event }, setSelectNode, setNodeMenuVisible, setMenuPosition);
        }
      };
      graphContainer?.addEventListener("contextmenu", handleNativeContextMenu);
    }

    setGraphInstance(graph);

    setIsReady(true);

    return () => {
      if (handleNativeContextMenu) graphContainer?.removeEventListener("contextmenu", handleNativeContextMenu);
      onGraphReady?.(null);
      graph.dispose();
    };
  }, [readOnly, onGraphReady]);

  // 数据加载效果
  useEffect(() => {
    if (!isReady || !graphInstance) return;
    if (!id) {
      graphInstance.clearCells()
      return
    }
    let active = true
    modelDetailApi('flow', id).then((response) => {
      if (response?.code !== 200) throw new Error(response?.msg || '模型加载失败')
      if (active) {
        drawData(graphInstance, response.data.graph_json.cells)
        markLoaded(graphInstance, id, response.data.revision)
        onGraphReady?.(graphInstance)
      }
    }).catch((error: unknown) => {
      if (active) message.error((error instanceof Error && error.message) || '模型加载失败')
    })
    return () => { active = false }
  }, [id, isReady, graphInstance, onGraphReady]);

  // 获取图形信息
  const saveGraph = async () => {
    if (!graphInstance) return;

    if (!id) {
      message.error('模型尚未创建，请返回模型库重新打开')
      return
    }
    try {
      await saveGraphVersion(graphInstance, 'flow', id)
      message.success('模型图形已保存')
    } catch (error) {
      message.error((error instanceof Error && error.message) || '模型保存失败')
    }
  };

  // 节点操作
  const editNodeHandler = () => {
    setNodeMenuVisible(false);
    setIsModalOpen(true);
  };

  //删除点
  const removeNodeHandler = () => {
    if (graphInstance && selectNode) {
      graphInstance.removeCell(selectNode);
      setNodeMenuVisible(false);
    }
  };

  //删除边
  const removeEdgeHandler = () => {
    if (graphInstance && selectedEdge) {
      graphInstance.removeCell(selectedEdge);
      setEdgeMenuVisible(false)
    }
  };


const addNode = () => {
    setSelectNode(null);
    setIsModalOpen(true);
  };

  const saveNode = (nodeData: NodeConfig) => {
    if (selectNode) {
      selectNode.setData({ ...selectNode.getData(), ...nodeData });
      selectNode.setAttrs({
        text: { text: nodeData.label },
        label: { text: nodeData.label },
        body: { stroke: nodeData.color },
      });
    } else if (graphInstance) {
      const index = graphInstance.getNodes().length;
      graphInstance.addNode({
        id: createGraphCellId(),
        x: 100 + (index % 4) * 210,
        y: 90 + Math.floor(index / 4) * 80,
        shape: '2-status-rect',
        data: nodeData,
      });
    }
    setIsModalOpen(false);
    setSelectNode(null);
  };

const globalText = useContext(GlobalContext)
  return (
    <div id="container" className={globalText?.isSubAppFlag?'container_subApp':'container'}>
      {!readOnly && <div id="stencil" />}
      <div id="graph-container" />

      <GraphActionBar
        graph={graphInstance}
        onSave={saveGraph}
        readOnly={readOnly}
        modelType="flow"
        extraAction={!readOnly && <Button type="primary" size="small" onClick={addNode}>新增节点</Button>}
      />

      {!readOnly && nodeMenuVisible && (
        <ul
          className="contextMenuList"
          style={{
            position: 'absolute',
            left: menuPosition.x,
            top: menuPosition.y,
          }}
        >
          <li onClick={editNodeHandler}>编辑信息</li>
          <li onClick={removeNodeHandler}>移除</li>
          <li onClick={() => setNodeMenuVisible(false)}>关闭菜单</li>
        </ul>
      )}
      {!readOnly && edgeMenuVisible && (
        <ul
          className="contextMenuList"
          style={{
            position: 'absolute',
            left: menuPosition.x,
            top: menuPosition.y,
          }}
        >
          <li onClick={removeEdgeHandler}>移除</li>
          <li onClick={() => setEdgeMenuVisible(false)}>关闭菜单</li>
        </ul>
      )}


      {!readOnly && <NodeConfigModal
        open={isModalOpen}
        initialValue={selectNode ? getNodeConfig(selectNode) : emptyNodeConfig()}
        onCancel={() => { setIsModalOpen(false); setSelectNode(null); }}
        onSave={saveNode}
      />}
    </div>
  );
};

export default X6Editor;
