import { describe, expect, it } from 'vitest'
import type { AutomatonView } from '../types/api'
import { cellText, tableToMatrix, toCsv, toTsv } from './csv'

const dfa: AutomatonView = {
  kind: 'dfa',
  states: [],
  alphabet: ['a', 'b'],
  start: 'A',
  accepting: ['B'],
  edges: [],
  table: {
    columns: ['a', 'b'],
    rows: [
      { state: 'A', is_start: true, is_final: false, cells: { a: ['B'], b: ['A'] } },
      { state: 'B', is_start: false, is_final: true, cells: { a: ['B'], b: [] } },
    ],
  },
}

describe('csv utils', () => {
  it('formats NFA cells as sets and DFA cells as single states', () => {
    expect(cellText('nfa', ['q1', 'q2'])).toBe('{q1, q2}')
    expect(cellText('dfa', ['B'])).toBe('B')
    expect(cellText('dfa', [])).toBe('φ')
  })

  it('builds a matrix with start/final columns', () => {
    expect(tableToMatrix(dfa)).toEqual([
      ['State', 'Start', 'Final', 'a', 'b'],
      ['A', 'yes', '', 'B', 'A'],
      ['B', '', 'yes', 'B', 'φ'],
    ])
  })

  it('quotes CSV fields that contain commas or quotes', () => {
    expect(toCsv([['{q1, q2}', 'say "hi"', 'plain']])).toBe('"{q1, q2}","say ""hi""",plain')
  })

  it('produces tab separated text', () => {
    expect(toTsv([['a', 'b'], ['c', 'd']])).toBe('a\tb\nc\td')
  })
})
