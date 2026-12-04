import { describe, expect, it } from 'vitest'
import type { AutomatonView } from '../types/api'
import { layoutAutomaton, NODE_SIZE } from './layout'

const view: AutomatonView = {
  kind: 'dfa',
  alphabet: ['a', 'b'],
  start: 'S',
  accepting: ['F'],
  states: [
    { id: 'S', label: 'Start', is_start: true, is_final: false, is_dead: false, members: [] },
    { id: 'A', label: 'A', is_start: false, is_final: false, is_dead: false, members: [] },
    { id: 'F', label: 'Final', is_start: false, is_final: true, is_dead: false, members: [] },
    { id: 'X', label: 'Trap', is_start: false, is_final: false, is_dead: true, members: [] },
  ],
  edges: [
    { id: 'S->A', source: 'S', target: 'A', symbols: ['a'], label: 'a' },
    { id: 'A->F', source: 'A', target: 'F', symbols: ['b'], label: 'b' },
    { id: 'F->A', source: 'F', target: 'A', symbols: ['a'], label: 'a' },
    { id: 'F->F', source: 'F', target: 'F', symbols: ['b'], label: 'b' },
    { id: 'F->X', source: 'F', target: 'X', symbols: ['b'], label: 'b' },
  ],
  table: { columns: ['a', 'b'], rows: [] },
}

describe('layout', () => {
  it('gives every visible state finite coordinates and keeps circles separated', () => {
    const { nodes } = layoutAutomaton(view, false)
    expect(nodes).toHaveLength(4)
    nodes.forEach((node) => {
      expect(Number.isFinite(node.x)).toBe(true)
      expect(Number.isFinite(node.y)).toBe(true)
    })
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j]
        const distance = Math.hypot(a.x - b.x, a.y - b.y)
        expect(distance).toBeGreaterThanOrEqual(NODE_SIZE)
      }
    }
  })

  it('hides dead states and transitions touching them', () => {
    const { nodes, edges } = layoutAutomaton(view, true)
    expect(nodes.map((node) => node.id)).toEqual(['S', 'A', 'F'])
    expect(edges.map((edge) => edge.id)).toEqual(['S->A', 'A->F', 'F->A', 'F->F'])
  })

  it('keeps start state to the left of its successor', () => {
    const { nodes } = layoutAutomaton(view, true)
    expect(nodes.find((node) => node.id === 'S')!.x).toBeLessThan(nodes.find((node) => node.id === 'A')!.x)
  })

  it('provides routed straight-segment points for every non-self transition', () => {
    const { edges } = layoutAutomaton(view, false)
    for (const edge of edges.filter((item) => item.source !== item.target)) {
      expect(edge.points.length).toBeGreaterThanOrEqual(2)
      edge.points.forEach((point) => {
        expect(Number.isFinite(point.x)).toBe(true)
        expect(Number.isFinite(point.y)).toBe(true)
      })
    }
  })

  it('leaves self-loop routing to the dedicated loop renderer', () => {
    const { edges } = layoutAutomaton(view, false)
    expect(edges.find((edge) => edge.id === 'F->F')!.points).toEqual([])
  })
})
