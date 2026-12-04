import { ArrowRight, BookOpen, CheckCircle2, FileText, GitBranch, Layers, Minimize2, Network, PlayCircle, Regex, Table2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Gate, PageHeader, Stat } from '../components/Common'

const LINKS = [
  { to: '/regex', icon: Regex, title: 'Regular expression', text: 'The expression, its alphabet, tokens and syntax tree.' },
  { to: '/visualizer', icon: Network, title: 'Visualizer', text: 'Zoom, pan and drag the NFA, DFA and minimized DFA.' },
  { to: '/simulator', icon: PlayCircle, title: 'String simulator', text: 'Run strings step by step and watch the path light up.' },
  { to: '/tables', icon: Table2, title: 'Transition tables', text: 'Copy tables or export them as CSV.' },
  { to: '/theory', icon: BookOpen, title: 'Theory', text: 'Plain-language notes on every algorithm used here.' },
  { to: '/report', icon: FileText, title: 'Report & export', text: 'Generate the PDF project report from real results.' },
]

export default function Dashboard() {
  return (
    <>
      <PageHeader
        title="Automata Studio"
        subtitle="Your regular expression, step by step: NFA, DFA by subset construction, and the minimal DFA by partitioning — then test any string."
      />
      <div className="card mb-6 grid gap-4 p-5 sm:grid-cols-3">
        <div><div className="text-xs text-ink-500">Student</div><div className="font-medium">Muhammad Jabbar</div></div>
        <div><div className="text-xs text-ink-500">Course</div><div className="font-medium">Theory of Automata (TOA)</div></div>
        <div><div className="text-xs text-ink-500">University</div><div className="font-medium">Riphah International University</div></div>
      </div>

      <Gate>
        {(data) => (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-ink-500">Current expression</span>
              <code className="rounded bg-ink-100 px-2 py-1 text-[13px] dark:bg-ink-800">{data.expression}</code>
              {data.equivalence.equivalent && (
                <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><CheckCircle2 size={15} />DFA and minimal DFA accept the same language</span>
              )}
            </div>
            <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Link to="/regex" className="card card-pad block hover:border-brand-500">
                <div className="mb-3 flex items-center gap-2 text-ink-500"><Regex size={16} />Regular expression</div>
                <code className="block break-words text-sm font-semibold text-ink-900 dark:text-white">{data.normalized}</code>
                <p className="muted mt-3">Alphabet Σ = {'{'}{data.alphabet.join(', ')}{'}'}</p>
              </Link>
              <Link to="/nfa" className="card card-pad block hover:border-brand-500">
                <div className="mb-3 flex items-center gap-2 text-ink-500"><GitBranch size={16} />NFA</div>
                <Stat label="States" value={data.summary.nfa_states} note={`${data.summary.nfa_transitions} transitions`} />
              </Link>
              <Link to="/dfa" className="card card-pad block hover:border-brand-500">
                <div className="mb-3 flex items-center gap-2 text-ink-500"><Layers size={16} />DFA (subset construction)</div>
                <Stat label="States" value={data.summary.dfa_states} note={`${data.dfa.accepting.length} accepting, complete`} />
              </Link>
              <Link to="/minimization" className="card card-pad block hover:border-brand-500">
                <div className="mb-3 flex items-center gap-2 text-ink-500"><Minimize2 size={16} />Minimized DFA</div>
                <Stat label="States" value={data.summary.min_dfa_states} note={`dead state removed, ${data.summary.states_saved} fewer than the DFA`} />
              </Link>
            </div>
          </>
        )}
      </Gate>

      <h2 className="h2 mb-3">Go to</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LINKS.map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="card group flex items-start gap-3 p-4 hover:border-brand-500">
            <Icon size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-sm font-medium">{title}<ArrowRight size={13} className="opacity-0 transition-opacity group-hover:opacity-100" /></div>
              <p className="muted">{text}</p>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
