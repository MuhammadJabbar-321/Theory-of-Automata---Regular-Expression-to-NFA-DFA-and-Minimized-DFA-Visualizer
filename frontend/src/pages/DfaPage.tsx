import { useState } from 'react'
import AutomatonDiagram from '../components/AutomatonDiagram'
import { Gate, PageHeader, Section } from '../components/Common'
import TransitionTable from '../components/TransitionTable'

export default function DfaPage() {
  const [hideDead, setHideDead] = useState(false)
  return (
    <>
      <PageHeader title="DFA — subset construction" subtitle="Conversion from NFA to DFA, using the method from class: every DFA state is a set of NFA states, and φ is the dead (trap) state." />
      <Gate>
        {(data) => (
          <>
            <Section title="Method">
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>Initially Q′ = φ.</li>
                <li>Add the start state of the NFA to Q′, then find its transitions.</li>
                <li>For each state in Q′ and each input symbol, find the set of states reached (move). If that set is not in Q′, add it to Q′. An empty set is the dead/trap state φ.</li>
                <li>In the DFA, the final states are all the states (sets) that contain a final state of the NFA.</li>
              </ol>
            </Section>
            <Section title="State mapping" hint="Which NFA states each DFA state stands for.">
              <div className="overflow-auto rounded-md border border-ink-200 dark:border-ink-700">
                <table className="w-full border-collapse text-left">
                  <thead><tr><th className="th">DFA state</th><th className="th">= set of NFA states</th><th className="th">Role</th></tr></thead>
                  <tbody>
                    {data.dfa.states.map((s) => (
                      <tr key={s.id}>
                        <td className="td font-semibold">{s.id}</td>
                        <td className="td break-words">{s.members.length ? `{${s.members.join(', ')}}` : 'φ (empty set)'}</td>
                        <td className="td font-sans text-xs">{[s.is_start && 'start', s.is_final && 'accepting (contains NFA accept state)', s.is_dead && 'dead / trap state'].filter(Boolean).join(', ') || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
            <Section title="Construction steps" hint="δ(S, a) = move(S, a), computed for every state and symbol.">
              <ol className="max-h-96 space-y-1.5 overflow-auto pr-2">
                {data.dfa.steps.map((s, i) => (
                  <li key={i} className="rounded-md border border-ink-200 px-3 py-2 text-sm dark:border-ink-700">
                    <span className="mr-2 text-xs text-ink-400">{i + 1}</span>
                    {s.description}
                    {s.is_new && <span className="badge ml-2 bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">new state</span>}
                  </li>
                ))}
              </ol>
            </Section>
            <Section title="DFA transition table">
              <TransitionTable
                view={data.dfa} title="DFA transition table" fileName="dfa-transition-table.csv"
                detail={(id) => { const m = data.dfa.states.find((s) => s.id === id)?.members ?? []; return m.length ? `{${m.join(', ')}}` : 'φ' }}
                detailHeader="NFA states"
              />
            </Section>
            <Section title="DFA state diagram" actions={
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hideDead} onChange={(e) => setHideDead(e.target.checked)} />Hide dead state φ</label>
            }>
              <AutomatonDiagram view={data.dfa} height={620} hideDead={hideDead} exportName="dfa-diagram" />
            </Section>
          </>
        )}
      </Gate>
    </>
  )
}
