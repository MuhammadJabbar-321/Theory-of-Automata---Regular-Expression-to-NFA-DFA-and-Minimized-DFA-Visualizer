import { useState } from 'react'
import AutomatonDiagram from '../components/AutomatonDiagram'
import { Gate, PageHeader } from '../components/Common'

const TABS = [
  { id: 'nfa', label: 'NFA' },
  { id: 'dfa', label: 'DFA' },
  { id: 'min', label: 'Minimized DFA' },
] as const

export default function Visualizer() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('min')
  const [hideDead, setHideDead] = useState(false)
  return (
    <>
      <PageHeader title="Visualizer" subtitle="Drag states to rearrange, scroll to zoom, drag the background to pan, click a state for its details. Export PNG or SVG from the diagram toolbar." />
      <Gate>
        {(data) => {
          const view = tab === 'nfa' ? data.nfa : tab === 'dfa' ? data.dfa : data.minimization.minimized
          return (
            <div className="card p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div role="tablist" aria-label="Automaton" className="inline-flex rounded-md border border-ink-200 p-0.5 dark:border-ink-700">
                  {TABS.map((t) => (
                    <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                      className={`rounded px-3 py-1.5 text-sm ${tab === t.id ? 'bg-brand-600 text-white' : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'}`}>{t.label}</button>
                  ))}
                </div>
                {tab === 'dfa' && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hideDead} onChange={(e) => setHideDead(e.target.checked)} />Hide dead state</label>}
              </div>
              <AutomatonDiagram view={view} height={680} hideDead={hideDead} exportName={`${tab}-diagram`} />
              <p className="muted mt-2">{view.states.length} states · {view.edges.length} edges (parallel transitions are merged into one labelled edge).</p>
            </div>
          )
        }}
      </Gate>
    </>
  )
}
