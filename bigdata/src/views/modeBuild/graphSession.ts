import type { Graph } from '@antv/x6'
import { saveModelApi } from '@/api'

const loaded = new WeakMap<Graph, { id: string; revision: number }>()
export const markLoaded = (graph: Graph, id: string, revision: number) => {
  if (!Number.isInteger(revision)) throw new Error('画布版本无效，请刷新')
  loaded.set(graph, { id, revision })
}

export async function saveGraphVersion(graph: Graph | null, kind: string, id: string) {
  const state = graph && loaded.get(graph)
  if (!graph || !state || id !== state.id) throw new Error('画布尚未加载完成，请稍后重试')
  const response = await saveModelApi(kind, { id, revision: state.revision, graph_json: graph.toJSON() })
  if (response.code !== 200) throw new Error(response.msg || '保存失败')
  state.revision = response.data.revision
  return state.revision
}
