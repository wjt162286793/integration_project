import React, { useEffect, useLayoutEffect, useRef, useState, useContext } from 'react'
import { Graph, Shape, Cell } from '@antv/x6'
import { Selection } from '@antv/x6-plugin-selection'
import { Clipboard } from '@antv/x6-plugin-clipboard'
import { History } from '@antv/x6-plugin-history'
import './index.less'
import { Button, message } from 'antd'
import { GlobalContext } from '@/global/context';
import { modelDetailApi } from '@/api'
import { markLoaded, saveGraphVersion } from '../graphSession'
import GraphActionBar from '../GraphActionBar'
import NodeConfigModal from '../NodeConfigModal'
import { emptyNodeConfig, getNodeConfig, NodeConfig } from '../nodeConfig'
import ModelNodePalette from '../ModelNodePalette'
import { createGraphCellId } from '../graphUtils'

const paletteItems = [
    { key: 'org-node', label: '结构节点', description: '部门或成员', color: '#16a673' },
]

interface OrganizationProps {
    id?: string
    readOnly?: boolean
    onGraphReady?: (graph: Graph | null) => void
}

export default function OrganizationEditor(props: OrganizationProps) {



    const { readOnly, onGraphReady } = props
    const [graphEntity, setGraphEntity] = useState<Graph | null>(null)
    const containerRef = useRef<HTMLDivElement>(null)

    const [menuVisible1, setMenuVisible1] = useState<boolean>(false)
    const [menuVisible2, setMenuVisible2] = useState<boolean>(false)
    const [menuVisible3, setMenuVisible3] = useState<boolean>(false)
    const [menuPosition, setMenuPosition] = useState<{ x: number, y: number } | null>(null)
    const [selectNode,setSelectNode] = useState<Cell | null>(null)
    const [editVisible,setEditVisible] = useState<boolean>(false)
    const [modeId,setModeId] = useState<string | null>(null)
    const [selectEdge,setSelectEdge] = useState<Cell | null>(null)
    const [newNodePosition, setNewNodePosition] = useState({ x: 120, y: 100 })

    useEffect(() => {
        const initFun = () => {
            Graph.registerNode(
                'org-node',
                {
                    width: 180,
                    height: 60,
                    // component: nodeCom,
                    markup: [
                        {
                            tagName: 'rect',
                            selector: 'body',
                        },
                        {
                            tagName: 'image',
                            selector: 'avatar',
                        },
                        {
                            tagName: 'text',
                            selector: 'rank',
                        },
                        {
                            tagName: 'text',
                            selector: 'name',
                        },
                    ],
                    attrs: {
                        body: {
                            refWidth: '100%',
                            refHeight: '100%',
                            fill: '#5F95FF',
                            stroke: '#5F95FF',
                            strokeWidth: 1,
                            rx: 10,
                            ry: 10,
                            pointerEvents: 'visiblePainted',
                        },
                        avatar: {
                            width: 48,
                            height: 48,
                            refX: 8,
                            refY: 6,
                        },
                        rank: {
                            refX: 0.9,
                            refY: 0.2,
                            fill: '#fff',
                            fontFamily: 'Courier New',
                            fontSize: 14,
                            textAnchor: 'end',
                            textDecoration: 'underline',
                        },
                        name: {
                            refX: 0.9,
                            refY: 0.6,
                            fill: '#fff',
                            fontFamily: 'Courier New',
                            fontSize: 14,
                            fontWeight: '800',
                            textAnchor: 'end',
                        },
                    },
                    ports: {
                        groups: {
                            top: {
                                position: 'top',
                                attrs: {
                                    circle: {
                                        r: 4,
                                        magnet: true,
                                        stroke: '#5f95ff',
                                        strokeWidth: 1,
                                        fill: '#fff',
                                    },
                                },
                            },
                            bottom: {
                                position: 'bottom',
                                attrs: {
                                    circle: {
                                        r: 4,
                                        magnet: true,
                                        stroke: '#5f95ff',
                                        strokeWidth: 1,
                                        fill: '#fff',
                                    },
                                },
                            },
                            left: {
                                position: 'left',
                                attrs: {
                                    circle: {
                                        r: 4,
                                        magnet: true,
                                        stroke: '#5f95ff',
                                        strokeWidth: 1,
                                        fill: '#fff',
                                    },
                                },
                            },
                            right: {
                                position: 'right',
                                attrs: {
                                    circle: {
                                        r: 4,
                                        magnet: true,
                                        stroke: '#5f95ff',
                                        strokeWidth: 1,
                                        fill: '#fff',
                                    },
                                },
                            },
                        },
                        items: [
                            {
                                group: 'top',
                            },
                            {
                                group: 'bottom',
                            },
                            {
                                group: 'left',
                            },
                            {
                                group: 'right',
                            },
                        ],
                    },
                }, true

            )
    }

        const createGraph = () => {
            if (!containerRef.current) return null
            initFun()
            const graph = new Graph({
                container: containerRef.current,
                interacting: !readOnly,
                connecting: {
                    anchor: 'orth',
                    router: 'manhattan',
                    createEdge() {
                        return new Shape.Edge({
                            id: createGraphCellId(),
                            attrs: {
                                line: {
                                    stroke: '#A2B1C3',
                                    strokeWidth: 2,
                                    targetMarker: {
                                        name: 'block',
                                        width: 12,
                                        height: 8,
                                    },
                                },
                            },
                            zIndex: 0,
                        })
                    }
                },
            })
            if (!readOnly) {
                graph
                    .use(new Selection({ rubberband: true, showNodeSelectionBox: true }))
                    .use(new Clipboard())
                    .use(new History())
                graph.on("node:contextmenu",(event)=>{
                    event.e.stopPropagation()
                    setMenuVisible2(true)
                    setSelectNode(event.node)
                    setMenuPosition({ x: event.e.clientX, y: event.e.clientY });
                })

                graph.on("edge:contextmenu",(event)=>{
                    event.e.stopPropagation()
                    setMenuVisible3(true)
                    setSelectEdge(event.edge)
                    setMenuPosition({ x: event.e.clientX, y: event.e.clientY });
                })

                graph.on("edge:mouseleave",(event)=>{
                    event.e.stopPropagation()
                    const edgeItem = event.edge
                    if(!edgeItem.getTargetPortId()){
                        graph.removeCell(edgeItem)
                    }
                    return false
                })
            }

            setGraphEntity(graph)
            return graph
        }



        const graph = createGraph()

        return () => {
            onGraphReady?.(null)
            graph?.dispose()
        }
    }, [onGraphReady, readOnly])


    useLayoutEffect(()=>{
        setModeId(props.id ?? null)
    }, [props.id])


    useEffect(()=>{
       if (!graphEntity) return
       if (!modeId) {
          graphEntity.clearCells()
          return
       }
       let active = true
       modelDetailApi('org', modeId).then((response) => {
          if (response?.code !== 200) throw new Error(response?.msg || '组织模型加载失败')
          if (active) {
            graphEntity.fromJSON(response.data.graph_json)
            markLoaded(graphEntity, modeId, response.data.revision)
            onGraphReady?.(graphEntity)
          }
       }).catch((error: unknown) => {
          if (active) message.error((error instanceof Error && error.message) || '组织模型加载失败')
       })
       return () => { active = false }
    },[modeId,graphEntity,onGraphReady])


    const male =
        'https://gw.alipayobjects.com/mdn/rms_43231b/afts/img/A*kUy8SrEDp6YAAAAAAAAAAAAAARQnAQ'
    const member = (x: number, y: number, nodeData: NodeConfig, image: string) => {
        setMenuVisible1(false)
        return graphEntity?.addNode({
            id: createGraphCellId(),
            x,
            y,
            shape: 'org-node',
            data: nodeData,
            attrs: {
                body: {
                    fill: nodeData.color,
                    stroke: nodeData.color,
                },
                avatar: {
                    opacity: 0.7,
                    'xlink:href': image,
                },
                rank: {
                    text: nodeData.customFields.department || '成员',
                    wordSpacing: '-5px',
                    letterSpacing: 0,
                },
                name: {
                    text: nodeData.label,
                    fontSize: 13,
                    fontFamily: 'Arial',
                    letterSpacing: 0,
                },
            },
        })
    }
    const graphContextMenuHandler = (event: React.MouseEvent) => {
        event.preventDefault();
        setMenuVisible1(true)
        const bounds = containerRef.current?.getBoundingClientRect()
        setMenuPosition({
            x: event.clientX - (bounds?.left || 0),
            y: event.clientY - (bounds?.top || 0),
        })
    }

    const closeMenuHandler1 = () => {
        setMenuVisible1(false)
    }
    const closeMenuHandler2 = () => {
        setMenuVisible2(false)
    }

    const beginAddNode = (position?: { x: number; y: number }) => {
        const index = graphEntity?.getNodes().length || 0
        setSelectNode(null)
        setNewNodePosition(position || { x: 100 + (index % 4) * 220, y: 90 + Math.floor(index / 4) * 100 })
        setMenuVisible1(false)
        setEditVisible(true)
    }

    const dropPaletteNode = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault()
        if (event.dataTransfer.getData('application/x-model-node') !== 'org-node' || !graphEntity) return
        const position = graphEntity.clientToLocal(event.clientX, event.clientY)
        beginAddNode({ x: position.x, y: position.y })
    }

    const getInfo = async ()=>{
        if (!graphEntity || !modeId) {
            message.error('模型尚未创建，请返回模型库重新打开')
            return
        }
        try {
            await saveGraphVersion(graphEntity, 'org', modeId)
            setMenuVisible1(false)
            message.success('组织架构图已保存')
        } catch (error) {
            message.error((error instanceof Error && error.message) || '模型保存失败')
        }
    }

    const openEditHandler = ()=>{
         setEditVisible(true)
         setMenuVisible2(false)
    }

    const saveNode = (nodeData: NodeConfig) => {
        if (selectNode?.isNode()) {
            const rank = nodeData.customFields.department || '成员'
            selectNode.setAttrs({
                body: { fill: nodeData.color, stroke: nodeData.color },
                name: { text: nodeData.label },
                rank: { text: rank },
            })
            selectNode.setData({ ...selectNode.getData(), ...nodeData })
        } else {
            member(newNodePosition.x, newNodePosition.y, nodeData, male)
        }
        setEditVisible(false)
        setSelectNode(null)
    }

    const clearGraph = ()=>{
        graphEntity?.clearCells()
        setMenuVisible1(false)
    }
    const removeNodeHandler = ()=>{
        if (selectNode) graphEntity?.removeCell(selectNode)
        setMenuVisible2(false)
    }

    const removeEdgeHandler = ()=>{
        if (selectEdge) graphEntity?.removeCell(selectEdge)
        setMenuVisible3(false)
    }
    const closeMenuHandler3 = ()=>{
        setMenuVisible3(false)
    }

const globalText = useContext(GlobalContext)
    return (
        <>
        <div className={`organization-editor ${globalText?.isSubAppFlag ? 'container_subApp' : 'container'}`}>
        {!readOnly && <ModelNodePalette items={paletteItems} />}
        <div
            ref={containerRef}
            className="organization-canvas"
            onContextMenu={readOnly ? undefined : graphContextMenuHandler}
            onDragOver={readOnly ? undefined : (event) => event.preventDefault()}
            onDrop={readOnly ? undefined : dropPaletteNode}
        />
            {!readOnly && menuVisible1 && (
                <ul
                    className='menu'
                    style={{
                        position: 'absolute',
                        left: menuPosition?.x,
                        top: menuPosition?.y,

                    }}
                >
                    <li onClick={() => beginAddNode(menuPosition || undefined)}>
                        新增成员
                    </li>
                    <li onClick={clearGraph}>
                        清空画布
                    </li>
                    <li onClick={getInfo}>
                        保存
                    </li>
                    <li onClick={closeMenuHandler1}>
                        关闭菜单
                    </li>
                </ul>
            )}
            {!readOnly && menuVisible2 && (
                <ul
                    className='menu'
                    style={{
                        position: 'fixed',
                        left: menuPosition?.x,
                        top: menuPosition?.y,

                    }}
                >
                    <li onClick={openEditHandler}>
                        编辑
                    </li>
                    <li onClick={removeNodeHandler}>
                        移除
                    </li>
                    <li onClick={closeMenuHandler2}>
                        关闭菜单
                    </li>
                </ul>
            )}
                        {!readOnly && menuVisible3 && (
                <ul
                    className='menu'
                    style={{
                        position: 'fixed',
                        left: menuPosition?.x,
                        top: menuPosition?.y,

                    }}
                >
                    <li onClick={removeEdgeHandler}>
                        移除
                    </li>
                    <li onClick={closeMenuHandler3}>
                        关闭菜单
                    </li>
                </ul>
            )}
        <GraphActionBar
            graph={graphEntity}
            onSave={getInfo}
            readOnly={readOnly}
            modelType="organization"
            extraAction={!readOnly && <Button type="primary" size="small" onClick={() => beginAddNode()}>新增节点</Button>}
        />
        {!readOnly && <NodeConfigModal
            open={editVisible}
            title={selectNode ? '编辑节点' : '新增结构节点'}
            initialValue={selectNode
                ? {
                    ...getNodeConfig(selectNode),
                    label: getNodeConfig(selectNode).label || String(selectNode.attr('name/text') || ''),
                    customFields: {
                        department: String(selectNode.attr('rank/text') || '成员'),
                        ...getNodeConfig(selectNode).customFields,
                    },
                }
                : { ...emptyNodeConfig(), label: '新增节点', customFields: { department: '成员' } }}
            onCancel={() => { setEditVisible(false); setSelectNode(null); }}
            onSave={saveNode}
        />}
        </div>
        </>


    )
}
