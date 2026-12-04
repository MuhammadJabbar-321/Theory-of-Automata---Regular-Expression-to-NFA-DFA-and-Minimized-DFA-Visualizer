import { useState } from 'react'
import AutomatonDiagram from '../components/AutomatonDiagram'
import { Gate, PageHeader, Section } from '../components/Common'
import TransitionTable from '../components/TransitionTable'
import type { MinimizationView } from '../types/api'

const fmtBlocks = (blocks: string[][]) => blocks.map((b) => `{${b.join(', ')}}`).join('   ')

/** Triangular table-filling matrix: a number = round in which the pair was marked, ≡ = equivalent. */
function PairMatrix({ min }: { min: MinimizationView }) {
  const states = min.original.states.map((s) => s.id)
  const info = new Map(min.pairs.map((p) => [`${p.first}|${p.second}`, p]))
  const rows = states.slice(1)
  const cols = states.slice(0, -1)
  return (
    <div className="overflow-auto">
      <table className="border-collapse text-center text-sm">
        <thead><tr><th className="th" />{cols.map((c) => <th key={c} className="th text-center">{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={r}>
              <th className="th">{r}</th>
              {cols.map((c, ci) => {
                if (ci > ri) return <td key={c} className="border border-ink-100 bg-ink-50 dark:border-ink-800 dark:bg-ink-950" />
                const p = info.get(`${c}|${r}`)
                if (!p) return <td key={c} className="border border-ink-100 dark:border-ink-800" />
                return p.distinguishable ? (
                  <td key={c} className="h-9 w-9 border border-ink-200 bg-red-50 font-mono text-red-800 dark:border-ink-700 dark:bg-red-950/40 dark:text-red-200" title={`Marked in round ${p.round}; distinguished by “${p.distinguisher}”`}>{p.round}</td>
                ) : (
                  <td key={c} className="h-9 w-9 border border-ink-200 bg-emerald-100 font-semibold text-emerald-800 dark:border-ink-700 dark:bg-emerald-900/50 dark:text-emerald-200" title="Equivalent — merged">≡</td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function MinimizationPage() {
  const [hideDead, setHideDead] = useState(false)
  return (
    <>
      <PageHeader title="DFA minimization" subtitle="Method 1 is the equivalence-theorem (partitioning) method from Week 5; Method 2, table filling (Myhill–Nerode), is used to double-check it." />
      <Gate>
        {(data) => {
          const min = data.minimization
          return (
            <>
              <Section title="Method 1 — partitioning (equivalence theorem)" hint="Steps from the lecture, applied to the DFA of this expression.">
                <ol className="mb-5 list-decimal space-y-1 pl-5 text-sm">
                  <li><b>Step 1:</b> eliminate all dead states and inaccessible states.
                    <span className="text-ink-500"> Here: dead state(s) <b className="text-ink-800 dark:text-ink-100">{min.removed_dead.join(', ') || 'none'}</b> removed; inaccessible states: <b className="text-ink-800 dark:text-ink-100">{min.removed_unreachable.join(', ') || 'none'}</b>.</span></li>
                  <li><b>Step 2:</b> draw the transition table (below).</li>
                  <li><b>Step 3:</b> P0 divides the states into non-final and final.</li>
                  <li><b>Steps 4–5:</b> in each block, separate states whose transitions go to different blocks; repeat until Pk = Pk-1.</li>
                  <li><b>Step 6:</b> states in the same block are equivalent — merge them.</li>
                </ol>

                <TransitionTable view={min.live} title="Step 2 — transition table after removing dead states" fileName="dfa-after-dead-removal.csv" />

                <h3 className="mb-2 mt-6 text-sm font-semibold">Steps 3–5 — partitions</h3>
                <div className="space-y-3">
                  {min.partition_steps.map((p) => (
                    <div key={p.k} className="rounded-md border border-ink-200 p-3 dark:border-ink-700">
                      <div className="flex flex-wrap items-baseline gap-x-3">
                        <span className="text-sm font-semibold">{p.k} Equivalence</span>
                        <code className="text-[13px]">{fmtBlocks(p.blocks)}</code>
                      </div>
                      <p className="muted mt-1">{p.note}</p>
                      {p.k > 0 && !p.stable && (
                        <details className="mt-1 text-sm">
                          <summary className="cursor-pointer text-brand-600">Why blocks split</summary>
                          <p className="muted my-1">Each state is shown with the block number (of P{p.k - 1}, numbered left to right) it reaches on {min.minimized.alphabet.join(', ')}. φ = no transition.</p>
                          <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[13px]">
                            {Object.entries(p.signatures).map(([s, sig]) => <span key={s}>{s}: ({sig.join(', ')})</span>)}
                          </div>
                        </details>
                      )}
                    </div>
                  ))}
                </div>

                <h3 className="mb-2 mt-6 text-sm font-semibold">Step 6 — merged states</h3>
                <div className="flex flex-wrap gap-2">
                  {min.groups.map((g) => (
                    <span key={g.name} className={`rounded-md border px-2.5 py-1 font-mono text-[13px] ${g.merged ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40' : 'border-ink-200 dark:border-ink-700'}`}>
                      {g.name}{g.merged ? ` = {${g.members.join(', ')}}` : ''}
                    </span>
                  ))}
                </div>
                <p className={`mt-3 text-sm ${data.equivalence.equivalent ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                  {data.equivalence.equivalent
                    ? 'Checked: the minimal DFA accepts exactly the same strings as the DFA before minimization.'
                    : `Mismatch found on “${data.equivalence.counterexample}”.`}
                </p>
              </Section>

              <Section title="Before and after" hint={`DFA before (${min.original.states.length} states) and the minimal DFA (${min.minimized.states.length} states). φ in the right table means “no transition” (the removed dead state).`}>
                <div className="grid gap-6 xl:grid-cols-2">
                  <TransitionTable view={min.original} title="Before minimization" fileName="dfa-before-minimization.csv" mergedInto={(id) => {
                    const target = min.state_map[id]
                    const g = min.groups.find((x) => x.name === target)
                    return g?.merged ? `${target} (merged)` : target
                  }} />
                  <TransitionTable view={min.minimized} title="Minimal DFA" fileName="minimized-dfa-transition-table.csv"
                    detail={(id) => `{${(min.minimized.states.find((s) => s.id === id)?.members ?? []).join(', ')}}`} detailHeader="Merged states" />
                </div>
              </Section>

              <Section title="Diagrams" actions={
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hideDead} onChange={(e) => setHideDead(e.target.checked)} />Hide dead state φ (first diagram)</label>
              }>
                <div className="space-y-6">
                  <div><h3 className="mb-2 text-sm font-semibold">DFA before minimization</h3><AutomatonDiagram view={min.original} height={600} hideDead={hideDead} exportName="dfa-diagram" /></div>
                  <div><h3 className="mb-2 text-sm font-semibold">Minimal DFA</h3><AutomatonDiagram view={min.minimized} height={460} exportName="minimal-dfa-diagram" /></div>
                </div>
              </Section>

              <Section title="Method 2 — table filling (Myhill–Nerode)" hint="Mark pairs that some string can tell apart; the pairs left unmarked are equivalent.">
                <div className="space-y-4">
                  {min.rounds.map((r) => (
                    <div key={r.index}>
                      <h3 className="mb-1 text-sm font-semibold">Round {r.index} <span className="font-normal text-ink-500">— {r.description} ({r.marked.length} pair{r.marked.length === 1 ? '' : 's'})</span></h3>
                      {r.marked.length > 0 && (
                        <div className="max-h-52 overflow-auto rounded-md border border-ink-200 dark:border-ink-700">
                          <table className="w-full border-collapse text-left">
                            <thead className="sticky top-0"><tr><th className="th">Pair</th><th className="th">Why</th><th className="th">Distinguishing string</th></tr></thead>
                            <tbody>{r.marked.map((m) => (
                              <tr key={`${m.first}${m.second}`}><td className="td whitespace-nowrap">({m.first}, {m.second})</td><td className="td font-sans text-xs">{m.reason}</td><td className="td">{m.distinguisher}</td></tr>
                            ))}</tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <h3 className="mb-2 mt-5 text-sm font-semibold">Table (number = round the pair was marked, ≡ = equivalent)</h3>
                <PairMatrix min={min} />
                <p className={`mt-3 text-sm ${min.methods_agree ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'}`}>
                  {min.methods_agree ? 'Both methods found exactly the same equivalent states.' : 'The two methods disagree — please report this.'}
                </p>
              </Section>
            </>
          )
        }}
      </Gate>
    </>
  )
}
