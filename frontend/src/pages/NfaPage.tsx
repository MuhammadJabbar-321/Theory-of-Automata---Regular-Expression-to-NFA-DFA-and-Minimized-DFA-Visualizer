import AutomatonDiagram from '../components/AutomatonDiagram'
import { Gate, PageHeader, Section } from '../components/Common'
import TransitionTable from '../components/TransitionTable'

const RULE_STYLE: Record<string, string> = {
  symbol: 'bg-ink-100 text-ink-700 dark:bg-ink-700 dark:text-ink-100',
  union: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
  concat: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200',
  star: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200',
  start: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200',
}

export default function NfaPage() {
  return (
    <>
      <PageHeader title="NFA — from the regular expression" subtitle="Every symbol of the expression becomes one state. For each node of the syntax tree we find which states can come first and last, and which state can follow which. Every transition reads exactly one input symbol." />
      <Gate>
        {(data) => (
          <>
            <Section title="Construction steps" hint={`${data.nfa.steps.length} steps, built bottom-up from the syntax tree. Start state ${data.nfa.start}, final states ${data.nfa.accepting.join(', ')}.`}>
              <div className="max-h-96 overflow-auto rounded-md border border-ink-200 dark:border-ink-700">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0"><tr><th className="th">#</th><th className="th">Rule</th><th className="th">Sub-expression</th><th className="th">Transitions added</th><th className="th">First / Last</th></tr></thead>
                  <tbody>
                    {data.nfa.steps.map((s) => (
                      <tr key={s.index} className="align-top">
                        <td className="td">{s.index}</td>
                        <td className="td"><span className={`badge ${RULE_STYLE[s.rule]}`}>{s.rule}</span></td>
                        <td className="td">{s.expression}</td>
                        <td className="td">
                          <div className="font-sans text-xs text-ink-500">{s.description}</div>
                          <div className="mt-1 flex flex-wrap gap-x-3 text-[12px]">{s.transitions.map((t, i) => <span key={i}>{t.source} –{t.symbol}→ {t.target}</span>)}</div>
                        </td>
                        <td className="td whitespace-nowrap text-xs">First: {s.first.join(', ') || '—'}<br />Last: {s.last.join(', ') || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
            <Section title="NFA transition table" hint="One row per state, one column per input symbol; a cell shows the SET of destination states.">
              <TransitionTable view={data.nfa} title="NFA transition table" fileName="nfa-transition-table.csv" />
            </Section>
            <Section title="NFA state diagram" hint="Drag states, scroll to zoom, click a state for details.">
              <AutomatonDiagram view={data.nfa} height={700} exportName="nfa-diagram" />
            </Section>
          </>
        )}
      </Gate>
    </>
  )
}
