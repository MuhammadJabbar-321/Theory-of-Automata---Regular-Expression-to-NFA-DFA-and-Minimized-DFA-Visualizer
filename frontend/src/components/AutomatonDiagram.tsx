import {
  Background, BaseEdge, Controls, EdgeLabelRenderer, Handle, Panel, Position, ReactFlow, ReactFlowProvider,
  getNodesBounds, getViewportForBounds, useReactFlow,
  type Edge, type EdgeProps, type Node, type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Image as ImageIcon, FileCode2 } from 'lucide-react'
import { toPng, toSvg } from 'html-to-image'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useAutomata } from '../context/AutomataContext'
import type { AutomatonKind, AutomatonView, StateView } from '../types/api'
import { downloadBlob } from '../utils/csv'
import { layoutAutomaton, NODE_SIZE } from '../utils/layout'

/* ---------- visual identity per automaton kind ---------- */
const KIND_STYLE: Record<AutomatonKind, { border: string; ring: string; label: string }> = {
  nfa: { border: '#475569', ring: '#475569', label: 'NFA' },
  dfa: { border: '#4338ca', ring: '#4338ca', label: 'DFA' },
  min_dfa: { border: '#0f766e', ring: '#0f766e', label: 'Minimized DFA' },
}

export interface DiagramHighlight {
  currentState?: string
  visitedStates?: string[]
  activeEdges?: { source: string; target: string; symbol: string }[]
}

interface StateData extends Record<string, unknown> {
  label: string
  isStart: boolean
  isFinal: boolean
  isDead: boolean
  kind: AutomatonKind
  status: 'current' | 'visited' | 'none'
}
interface EdgeData extends Record<string, unknown> {
  label: string
  curvature: number
  routePoints: { x: number; y: number }[]
  active: boolean
  toDead: boolean
  loopBelow: boolean
}

type StateNodeType = Node<StateData, 'state'>
type AutomatonEdgeType = Edge<EdgeData, 'automaton'>

/* ---------- custom node: circle, double circle for final, green for start ---------- */
function StateNode({ data, selected }: NodeProps<StateNodeType>) {
  const glow = data.status === 'current' ? '0 0 0 5px #f59e0b' : data.status === 'visited' ? '0 0 0 3px #fcd34d' : selected ? '0 0 0 3px #93c5fd' : 'none'
  return (
    <div
      title={data.label}
      style={{
        width: NODE_SIZE, height: NODE_SIZE, borderRadius: '50%', boxSizing: 'border-box', position: 'relative',
        background: data.isDead ? '#f8fafc' : '#67e8f9', color: '#0f172a',
        border: `1.6px ${data.isDead ? 'dashed' : 'solid'} #111827`,
        boxShadow: glow, display: 'grid', placeItems: 'center', fontSize: data.label.length > 3 ? 10 : 14, fontWeight: 600,
      }}
    >
      {data.isFinal && (
        <span style={{ position: 'absolute', inset: 4, borderRadius: '50%', border: '1.6px solid #111827', pointerEvents: 'none' }} />
      )}
      {data.label}
      {data.isStart && (
        <svg width="26" height="12" style={{ position: 'absolute', left: -30, top: NODE_SIZE / 2 - 6, pointerEvents: 'none' }}>
          <line x1="0" y1="6" x2="20" y2="6" stroke="#334155" strokeWidth="1.5" />
          <polygon points="26,6 18,2 18,10" fill="#334155" />
        </svg>
      )}
      <Handle type="target" position={Position.Left} style={{ opacity: 0, left: '50%', top: '50%', width: 1, height: 1, minWidth: 1, minHeight: 1, border: 0 }} isConnectable={false} />
      <Handle type="source" position={Position.Right} style={{ opacity: 0, left: '50%', top: '50%', width: 1, height: 1, minWidth: 1, minHeight: 1, border: 0 }} isConnectable={false} />
    </div>
  )
}

/* ---------- custom edge: arc + arrowhead + label (handles self loops and parallel edges) ---------- */
const R = NODE_SIZE / 2

function arrowHead(tip: [number, number], ux: number, uy: number, size = 11): string {
  const left = [tip[0] - size * ux + size * 0.45 * uy, tip[1] - size * uy - size * 0.45 * ux]
  const right = [tip[0] - size * ux - size * 0.45 * uy, tip[1] - size * uy + size * 0.45 * ux]
  return `${tip[0]},${tip[1]} ${left[0]},${left[1]} ${right[0]},${right[1]}`
}

function unitVector(vx: number, vy: number): [number, number] {
  const length = Math.hypot(vx, vy) || 1
  return [vx / length, vy / length]
}

function AutomatonEdge({ id, source, target, sourceX, sourceY, targetX, targetY, data }: EdgeProps<AutomatonEdgeType>) {
  const d = data!
  const color = d.active ? '#d97706' : d.toDead ? '#94a3b8' : '#475569'
  const width = d.active ? 3 : 1.8
  const dash = d.toDead && !d.active ? '6 5' : undefined
  const labelBox = (x: number, y: number) => (
    <EdgeLabelRenderer>
      <div
        className="nodrag nopan"
        style={{
          position: 'absolute', transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`, pointerEvents: 'all',
          background: '#ffffff', color: d.active ? '#b45309' : d.toDead ? '#64748b' : '#111827', border: '0',
          borderRadius: 2, padding: '0px 3px', fontSize: 13, fontFamily: 'ui-monospace, Consolas, monospace', fontWeight: 600, whiteSpace: 'nowrap',
        }}
      >
        {d.label}
      </div>
    </EdgeLabelRenderer>
  )

  if (source === target) {
    const nodeX = (sourceX + targetX) / 2, nodeY = (sourceY + targetY) / 2
    if (d.loopBelow) {
      // Self loop UNDER the node (used for the dead state, whose other edges arrive from above).
      const x = nodeX, y = nodeY + R
      const path = `M ${x - 13} ${y - 1} C ${x - 48} ${y + 70}, ${x + 48} ${y + 70}, ${x + 13} ${y - 1}`
      return (
        <>
          <BaseEdge id={id} path={path} style={{ stroke: color, strokeWidth: width, fill: 'none', strokeDasharray: dash }} />
          <polygon points={arrowHead([x + 13, y - 1], 0.25, -0.97)} fill={color} />
          {labelBox(x, y + 62)}
        </>
      )
    }
    const x = nodeX, y = nodeY - R
    const path = `M ${x - 13} ${y + 1} C ${x - 48} ${y - 70}, ${x + 48} ${y - 70}, ${x + 13} ${y + 1}`
    return (
      <>
        <BaseEdge id={id} path={path} style={{ stroke: color, strokeWidth: width, fill: 'none', strokeDasharray: dash }} />
        <polygon points={arrowHead([x + 13, y + 1], 0.25, 0.97)} fill={color} />
        {labelBox(x, y - 58)}
      </>
    )
  }

  // Use Dagre's orthogonal route for ordinary transitions. These are straight
  // horizontal/vertical segments with small elbows rather than oversized curves.
  if (d.routePoints.length >= 2) {
    const points = d.routePoints
    const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ')
    const tip = points[points.length - 1]
    const previous = points[points.length - 2]
    const [tx, ty] = unitVector(tip.x - previous.x, tip.y - previous.y)
    // Put the label at the centre of the longest straight segment, not on an elbow.
    let longest = -1
    let labelX = points[0].x, labelY = points[0].y
    for (let i = 1; i < points.length; i++) {
      const segment = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
      if (segment > longest) {
        longest = segment
        labelX = (points[i].x + points[i - 1].x) / 2
        labelY = (points[i].y + points[i - 1].y) / 2
      }
    }
    return (
      <>
        <BaseEdge id={id} path={path} style={{ stroke: color, strokeWidth: width, fill: 'none', strokeDasharray: dash }} />
        <polygon points={arrowHead([tip.x, tip.y], tx, ty)} fill={color} />
        {labelBox(labelX, labelY)}
      </>
    )
  }

  const dx = targetX - sourceX, dy = targetY - sourceY
  const dist = Math.hypot(dx, dy) || 1
  const ux = dx / dist, uy = dy / dist
  // Bend to the left of the direction of travel (screen coordinates, y down).
  const bend = d.curvature * dist
  const cx = (sourceX + targetX) / 2 + uy * bend
  const cy = (sourceY + targetY) / 2 - ux * bend
  const unit = (vx: number, vy: number): [number, number] => {
    const l = Math.hypot(vx, vy) || 1
    return [vx / l, vy / l]
  }
  const [sx, sy] = unit(cx - sourceX, cy - sourceY)
  const [ex, ey] = unit(cx - targetX, cy - targetY)
  const p0: [number, number] = [sourceX + R * sx, sourceY + R * sy]
  const tip: [number, number] = [targetX + (R + 1) * ex, targetY + (R + 1) * ey]
  const [tx, ty] = unit(tip[0] - cx, tip[1] - cy)
  const path = `M ${p0[0]} ${p0[1]} Q ${cx} ${cy} ${tip[0]} ${tip[1]}`
  const u = d.toDead ? 0.3 : 0.5 // position of the label along the curve
  const mx = (1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * cx + u * u * tip[0]
  const my = (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * cy + u * u * tip[1]
  return (
    <>
      <BaseEdge id={id} path={path} style={{ stroke: color, strokeWidth: width, fill: 'none', strokeDasharray: dash }} />
      <polygon points={arrowHead(tip, tx, ty)} fill={color} />
      {labelBox(mx, my)}
    </>
  )
}

const nodeTypes = { state: StateNode }
const edgeTypes = { automaton: AutomatonEdge }

/* ---------- the flow canvas ---------- */
interface Props {
  view: AutomatonView
  height?: number
  hideDead?: boolean
  highlight?: DiagramHighlight
  exportName?: string
}

function Canvas({ view, height = 480, hideDead = true, highlight, exportName = 'automaton'}: Props) {
  const { notify } = useAutomata()
  const { getNodes } = useReactFlow()
  const wrapper = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<StateView | null>(null)

  const { nodes, edges } = useMemo(() => {
    const layout = layoutAutomaton(view, hideDead)
    const stateById = new Map(view.states.map((s) => [s.id, s]))
    const visited = new Set(highlight?.visitedStates ?? [])
    const active = highlight?.activeEdges ?? []
    const flowNodes: StateNodeType[] = layout.nodes.map((n) => {
      const s = stateById.get(n.id)!
      return {
        id: n.id, type: 'state', position: { x: n.x, y: n.y },
        data: {
          label: s.label, isStart: s.is_start, isFinal: s.is_final, isDead: s.is_dead, kind: view.kind,
          status: highlight?.currentState === n.id ? 'current' : visited.has(n.id) ? 'visited' : 'none',
        },
      }
    })
    const flowEdges: AutomatonEdgeType[] = layout.edges.map((e) => ({
      id: e.id, source: e.source, target: e.target, type: 'automaton',
      data: {
        label: e.label, curvature: 0, routePoints: e.points, toDead: !!stateById.get(e.target)?.is_dead, loopBelow: !!stateById.get(e.source)?.is_dead,
        active: active.some((a) => a.source === e.source && a.target === e.target && e.symbols.includes(a.symbol)),
      },
    }))
    return { nodes: flowNodes, edges: flowEdges }
  }, [view, hideDead, highlight])

  const exportImage = useCallback(async (format: 'png' | 'svg') => {
    const viewport = wrapper.current?.querySelector<HTMLElement>('.react-flow__viewport')
    if (!viewport) return
    try {
      const bounds = getNodesBounds(getNodes())
      const width = Math.max(900, Math.round(bounds.width + 240))
      const heightPx = Math.max(500, Math.round(bounds.height + 280))
      const vp = getViewportForBounds(bounds, width, heightPx, 0.2, 2, 0.12)
      const options = {
        backgroundColor: '#ffffff', width, height: heightPx,
        style: { width: `${width}px`, height: `${heightPx}px`, transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})` },
      }
      if (format === 'png') {
        const url = await toPng(viewport, { ...options, pixelRatio: 2 })
        downloadBlob(`${exportName}.png`, await (await fetch(url)).blob())
      } else {
        const url = await toSvg(viewport, options)
        downloadBlob(`${exportName}.svg`, await (await fetch(url)).blob())
      }
      notify('success', `${exportName}.${format} downloaded.`)
    } catch {
      notify('error', 'Could not export the diagram image.')
    }
  }, [exportName, getNodes, notify])

  return (
    <div ref={wrapper} className="diagram-paper overflow-hidden rounded-md border border-ink-200 dark:border-ink-700" style={{ height }}>
      <ReactFlow
        key={`${view.kind}-${hideDead}-${view.states.length}-${view.edges.length}`}
        nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
        fitView={nodes.length <= 14} fitViewOptions={{ padding: 0.25, maxZoom: 1.1 }} minZoom={0.1}
        onInit={(instance) => {
          // Big automata (the NFA): start at a readable zoom on the left part; use the fit-view button for everything.
          if (nodes.length <= 14) return
          const width = wrapper.current?.clientWidth ?? 1000
          const minX = Math.min(...nodes.map((n) => n.position.x))
          const visible = nodes.filter((n) => n.position.x <= minX + width / 0.6)
          void instance.fitView({ nodes: visible, padding: 0.12, minZoom: 0.45, maxZoom: 0.8 })
        }} maxZoom={2.5}
        nodesConnectable={false} edgesFocusable={false} proOptions={{ hideAttribution: true }}
        onNodeClick={(_, node) => setSelected(view.states.find((s) => s.id === node.id) ?? null)}
        onPaneClick={() => setSelected(null)}
      >
        <Background color="#ffffff" />
        <Controls showInteractive={false} />
                <Panel position="top-left">
          <span className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium" style={{ color: KIND_STYLE[view.kind].border }}>{KIND_STYLE[view.kind].label}{nodes.length > 14 ? ' · drag to pan, use ⤢ (bottom-left) to fit all' : ''}</span>
        </Panel>
        <Panel position="top-right">
          <div className="flex gap-1.5">
            <button className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50" onClick={() => exportImage('png')}><ImageIcon size={12} className="mr-1 inline" />PNG</button>
            <button className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 hover:bg-slate-50" onClick={() => exportImage('svg')}><FileCode2 size={12} className="mr-1 inline" />SVG</button>
          </div>
        </Panel>
        <Panel position="bottom-left">
          <div className="flex items-center gap-3 rounded border border-slate-200 bg-white/95 px-2 py-1 text-[11px] text-slate-600">
            <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full border border-slate-500 bg-green-300" />start</span>
            <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full border-2 border-double border-slate-600 bg-white" />final</span>
            <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full border border-slate-500 bg-white" />normal</span>
            {view.states.some((st) => st.is_dead) && <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full border border-dashed border-slate-400 bg-white" />dead state φ (dashed edges)</span>}
          </div>
        </Panel>
        {selected && (
          <Panel position="bottom-right">
            <div className="max-w-64 rounded border border-slate-300 bg-white p-3 text-xs text-slate-700 shadow-sm">
              <div className="mb-1 text-sm font-semibold text-slate-900">State {selected.label}</div>
              <div>{[selected.is_start && 'start state', selected.is_final && 'final (accepting) state', selected.is_dead && 'dead / trap state'].filter(Boolean).join(' · ') || 'normal state'}</div>
              {selected.members.length > 0 && (
                <div className="mt-1 break-words font-mono">{view.kind === 'min_dfa' ? 'merges' : 'contains'} {'{'}{selected.members.join(', ')}{'}'}</div>
              )}
              <div className="mt-1">
                {view.edges.filter((e) => e.source === selected.id).map((e) => `${e.label}→${e.target}`).join('   ') || 'no outgoing transitions'}
              </div>
            </div>
          </Panel>
        )}
      </ReactFlow>
    </div>
  )
}

export default function AutomatonDiagram(props: Props) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  )
}
