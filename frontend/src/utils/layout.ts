import dagre from '@dagrejs/dagre'
import type { AutomatonView } from '../types/api'

/** Diameter of each state circle in the diagram. */
export const NODE_SIZE = 42
const RANK_SEP = 125
const NODE_SEP = 105

export interface Point { x: number; y: number }
export interface LayoutNode { id: string; x: number; y: number }
export interface LayoutEdge {
  id: string
  source: string
  target: string
  label: string
  symbols: string[]
  /** Dagre's orthogonal route: mostly straight horizontal/vertical segments. */
  points: Point[]
}

/**
 * Arrange states in a clean left-to-right layered layout and use Dagre's
 * orthogonal edge routing. This keeps state names untouched and avoids the
 * large decorative curves that made dense NFAs difficult to read.
 */
export function layoutAutomaton(view: AutomatonView, hideDead: boolean): { nodes: LayoutNode[]; edges: LayoutEdge[] } {
  const states = view.states.filter((s) => !(hideDead && s.is_dead))
  const keep = new Set(states.map((s) => s.id))
  const edges = view.edges.filter((e) => keep.has(e.source) && keep.has(e.target))

  const graph = new dagre.graphlib.Graph({ multigraph: true })
  graph.setGraph({
    rankdir: 'LR',
    ranker: 'network-simplex',
    ranksep: RANK_SEP,
    nodesep: NODE_SEP,
    edgesep: 34,
    marginx: 70,
    marginy: 65,
  })
  graph.setDefaultEdgeLabel(() => ({}))

  states.forEach((state) => graph.setNode(state.id, { width: NODE_SIZE, height: NODE_SIZE }))
  edges.forEach((edge) => {
    if (edge.source !== edge.target) graph.setEdge(edge.source, edge.target, {}, edge.id)
  })

  dagre.layout(graph)

  const nodes: LayoutNode[] = states.map((state) => {
    const node = graph.node(state.id)
    return { id: state.id, x: node.x - NODE_SIZE / 2, y: node.y - NODE_SIZE / 2 }
  })

  const layoutEdges: LayoutEdge[] = edges.map((edge) => {
    if (edge.source === edge.target) {
      return { ...edge, points: [] }
    }
    const routed = graph.edge({ v: edge.source, w: edge.target, name: edge.id }) as { points?: Point[] } | undefined
    return { ...edge, points: routed?.points?.map((point) => ({ x: point.x, y: point.y })) ?? [] }
  })

  return { nodes, edges: layoutEdges }
}
