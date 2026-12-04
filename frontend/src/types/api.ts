/** TypeScript mirror of the JSON returned by the FastAPI backend (see backend/app/services/serializers.py). */

export type AutomatonKind = 'nfa' | 'dfa' | 'min_dfa'

export interface StateView {
  id: string
  label: string
  is_start: boolean
  is_final: boolean
  is_dead: boolean
  members: string[]
}

export interface EdgeView {
  id: string
  source: string
  target: string
  symbols: string[]
  label: string
}

export interface TableRow {
  state: string
  is_start: boolean
  is_final: boolean
  cells: Record<string, string[]>
}

export interface AutomatonView {
  kind: AutomatonKind
  states: StateView[]
  alphabet: string[]
  start: string
  accepting: string[]
  edges: EdgeView[]
  table: { columns: string[]; rows: TableRow[] }
}

export interface NfaStep {
  index: number
  rule: 'symbol' | 'union' | 'concat' | 'star' | 'start'
  expression: string
  first: string[]
  last: string[]
  nullable: boolean
  new_states: string[]
  transitions: { source: string; symbol: string; target: string }[]
  description: string
}

export interface SubsetStep {
  kind: 'start' | 'transition'
  source: string | null
  symbol: string | null
  move: string[]
  target: string
  is_new: boolean
  description: string
}

export interface MarkedPairView {
  first: string
  second: string
  symbol: string | null
  distinguisher: string
  reason: string
}

export interface PairInfo {
  first: string
  second: string
  distinguishable: boolean
  round: number | null
  distinguisher: string | null
  reason: string
}

export interface PartitionStep {
  k: number
  blocks: string[][]
  signatures: Record<string, string[]>
  stable: boolean
  note: string
}

export interface MinimizationView {
  original: AutomatonView
  live: AutomatonView
  minimized: AutomatonView
  removed_unreachable: string[]
  removed_dead: string[]
  added_dead_state: boolean
  partition_steps: PartitionStep[]
  rounds: { index: number; description: string; marked: MarkedPairView[] }[]
  pairs: PairInfo[]
  groups: { name: string; members: string[]; merged: boolean }[]
  state_map: Record<string, string>
  methods_agree: boolean
}

export interface AstNode {
  type: 'symbol' | 'union' | 'concat' | 'star'
  label: string
  children: AstNode[]
}

export interface Token {
  kind: string
  value: string
  position: number
}

export interface ConvertResult {
  expression: string
  normalized: string
  alphabet: string[]
  tokens: Token[]
  ast: AstNode
  nfa: AutomatonView & { steps: NfaStep[] }
  dfa: AutomatonView & { steps: SubsetStep[] }
  minimization: MinimizationView
  equivalence: { equivalent: boolean; counterexample: string | null }
  summary: {
    nfa_states: number
    nfa_transitions: number
    dfa_states: number
    min_dfa_states: number
    alphabet_size: number
    states_saved: number
  }
}

export interface TraceStep {
  index: number
  source: string
  symbol: string
  target: string | null
}

export interface SimulationTrace {
  input: string
  accepted: boolean
  final_state: string
  message: string
  steps: TraceStep[]
}

export interface SimulationResult {
  input: string
  nfa_accepted: boolean
  dfa: SimulationTrace
  min_dfa: SimulationTrace
  consistent: boolean
}

export interface ProjectInfo {
  title: string
  subtitle: string
  student: string
  course: string
  university: string
  expression: string
}
