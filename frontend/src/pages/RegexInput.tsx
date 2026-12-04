import { Gate, PageHeader, Section } from '../components/Common'
import ExpressionSearch from '../components/ExpressionSearch'
import { useAutomata } from '../context/AutomataContext'
import type { AstNode } from '../types/api'

function TreeNode({ node }: { node: AstNode }) {
  const names = { union: 'Union  +', concat: 'Concat  ·', star: 'Star  *', symbol: `Symbol  ${node.label}` }
  return (
    <li>
      <span className="font-mono text-[13px]">{names[node.type]}</span>
      {node.children.length > 0 && (
        <ul className="ml-3 border-l border-ink-200 pl-3 dark:border-ink-700">{node.children.map((c, i) => <TreeNode key={i} node={c} />)}</ul>
      )}
    </li>
  )
}

export default function RegexInput() {
  const { unlocked } = useAutomata()
  return (
    <>
      <PageHeader title="Regular expression" subtitle="Enter the regular expression of your project. This website works only on that expression; every NFA, DFA, table and diagram comes from it." />
      <Section title="Search" hint="Spacing does not matter. Any other expression is refused with a message.">
        <ExpressionSearch autoFocus={!unlocked} />
      </Section>
      <Gate prompt={false}>
        {(data) => (
          <>
            <Section title="Expression">
              <code className="block break-words rounded-md bg-ink-50 px-4 py-3 text-lg font-semibold text-ink-900 dark:bg-ink-800 dark:text-white">{data.expression}</code>
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                <div><div className="text-xs text-ink-500">Alphabet Σ</div><code>{'{'}{data.alphabet.join(', ')}{'}'}</code></div>
                <div><div className="text-xs text-ink-500">Same expression with minimal brackets</div><code>{data.normalized}</code></div>
                <div><div className="text-xs text-ink-500">Language</div><span>strings <code>d fⁿ g</code> (n ≥ 0) and the string <code>gd</code></span></div>
              </div>
              <p className="muted mt-4 max-w-3xl">
                Reading it: <code>dfg</code> or <code>d(f + ff + fff)*g</code> or <code>gd</code>. Inside the star, blocks of one, two or three f’s can repeat
                any number of times, so any number of f’s fits between <code>d</code> and <code>g</code> (this already includes <code>dg</code> and <code>dfg</code>).
              </p>
            </Section>

            <div className="grid gap-6 lg:grid-cols-2">
              <Section title="Operators" hint="Precedence from highest to lowest.">
                <table className="w-full text-sm">
                  <thead><tr><th className="th">Written</th><th className="th">Meaning</th><th className="th">Precedence</th></tr></thead>
                  <tbody>
                    <tr><td className="td">*</td><td className="td font-sans">Star: zero or more repetitions</td><td className="td font-sans">1 (highest)</td></tr>
                    <tr><td className="td">ab</td><td className="td font-sans">Concatenation</td><td className="td font-sans">2</td></tr>
                    <tr><td className="td">+</td><td className="td font-sans">Union (choice)</td><td className="td font-sans">3 (lowest)</td></tr>
                    <tr><td className="td">( )</td><td className="td font-sans">Grouping</td><td className="td font-sans">—</td></tr>
                  </tbody>
                </table>
              </Section>
              <Section title="Abstract syntax tree" hint="The parser reads the expression into this tree; the NFA is built from it, bottom-up.">
                <ul><TreeNode node={data.ast} /></ul>
              </Section>
            </div>

            <Section title="Tokens">
              <div className="flex flex-wrap gap-1.5">
                {data.tokens.map((t) => (
                  <span key={t.position} className="rounded border border-ink-200 px-1.5 py-0.5 font-mono text-xs dark:border-ink-700" title={`${t.kind} at position ${t.position}`}>{t.value}<sub className="text-ink-400"> {t.position}</sub></span>
                ))}
              </div>
            </Section>
          </>
        )}
      </Gate>
    </>
  )
}
