import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader, Section } from '../components/Common'
import { useAutomata } from '../context/AutomataContext'

function Math({ children }: { children: ReactNode }) {
  return <code className="rounded bg-ink-100 px-1.5 py-0.5 text-[13px] dark:bg-ink-800">{children}</code>
}

function InApp({ children }: { children: ReactNode }) {
  return <div className="mt-3 rounded-md border-l-4 border-brand-500 bg-brand-50 px-3 py-2 text-sm dark:bg-brand-700/15"><b>In this app:</b> {children}</div>
}

export default function TheoryPage() {
  const { data } = useAutomata()
  const startStep = data?.dfa.steps[0]
  return (
    <>
      <PageHeader title="Theory" subtitle="Short explanations of every idea the app uses, with the exact place where you can see it happen." />
      <div className="prose-sm max-w-3xl space-y-0 text-[15px] leading-relaxed [&_p]:mb-2">
        <Section title="Regular expression (RE)">
          <p>A regular expression describes a <b>language</b>, i.e. a set of strings, using three operations over an alphabet <Math>Σ</Math>:</p>
          <ul className="mb-2 list-disc pl-5">
            <li>Union <Math>R + S</Math>: strings of R or of S.</li>
            <li>Concatenation <Math>RS</Math>: a string of R followed by a string of S.</li>
            <li>Kleene star <Math>R*</Math>: zero or more strings of R glued together, <Math>R* = ε + R + RR + …</Math></li>
          </ul>
          <p>Example: <Math>d(f + ff + fff)*g</Math> describes <Math>d</Math>, then any number of f-blocks of size 1, 2 or 3, then <Math>g</Math>. Since every number is a sum of 1s, 2s and 3s, this is the same as <Math>d fⁿ g</Math> for every <Math>n ≥ 0</Math>.</p>
          <InApp>the <Link className="text-brand-600 underline" to="/regex">Regular expression</Link> page shows your expression and its syntax tree. Precedence: star, then concatenation, then union.</InApp>
        </Section>

        <Section title="NFA — Non-deterministic Finite Automaton">
          <p>An NFA is a 5-tuple <Math>(Q, Σ, δ, q₀, F)</Math>. Unlike a DFA, <Math>δ(q, a)</Math> is a <i>set</i> of states, and it may have several final states. Every move reads exactly one input symbol. A string is accepted if <i>some</i> path reaches a final state.</p>
          <InApp>the <Link className="text-brand-600 underline" to="/nfa">NFA</Link> page lists the generated NFA as a table where cells are sets.</InApp>
        </Section>

        <Section title="DFA — Deterministic Finite Automaton">
          <p>A DFA is also <Math>(Q, Σ, δ, q₀, F)</Math> but <Math>δ: Q × Σ → Q</Math> gives <b>exactly one</b> next state for every symbol. It reads a string symbol by symbol and accepts if it ends in a final state. A DFA is <i>complete</i> when it has a dead (trap) state <Math>φ</Math> that absorbs every missing transition.</p>
          <InApp>the <Link className="text-brand-600 underline" to="/simulator">Simulator</Link> prints one line per DFA transition, e.g. <Math>A --d--&gt; B</Math>.</InApp>
        </Section>

        <Section title="move(S, a)">
          <p><Math>move(S, a)</Math> is the set of states reachable from <Math>S</Math> by one transition labelled <Math>a</Math>.</p>
          {startStep && <InApp>for <code>{data?.expression}</code> the DFA start state is {startStep.description}</InApp>}
        </Section>

        <Section title="RE → NFA construction">
          <p>Every symbol of the expression becomes one NFA state (numbered left to right), plus a start state q₀. Walk the syntax tree bottom-up and find, for each part, the states that can come <b>first</b> (First) and <b>last</b> (Last):</p>
          <ul className="mb-2 list-disc pl-5">
            <li><Math>a</Math>: one new state <Math>p</Math>, with First = Last = {'{p}'}.</li>
            <li><Math>R + S</Math>: First = First(R) ∪ First(S), Last = Last(R) ∪ Last(S).</li>
            <li><Math>RS</Math>: every state in Last(R) gets the transitions of the states in First(S).</li>
            <li><Math>R*</Math>: every state in Last(R) gets the transitions of the states in First(R), so R can repeat.</li>
          </ul>
          <p>Finally q₀ gets the transitions of First(whole expression). The final states are Last(whole expression), plus q₀ if the expression matches the empty string. The result has one state per symbol plus the start state, and it accepts exactly the language of the expression.</p>
          <InApp>every step is listed on the NFA page, with the exact states and transitions it created.</InApp>
        </Section>

        <Section title="Subset construction (NFA → DFA)">
          <p>Each DFA state is a <b>set of NFA states</b>. Start with Q′ = φ, then add <Math>{'{q₀}'}</Math>. For each state <Math>S</Math> and symbol <Math>a</Math> compute <Math>T = move(S, a)</Math>; if <Math>T</Math> is new, it becomes a new DFA state. A DFA state is final when its set contains a final state of the NFA. The empty set becomes the dead state φ.</p>
          <InApp>the <Link className="text-brand-600 underline" to="/dfa">DFA</Link> page shows the mapping “DFA state = {'{NFA states}'}” and every move computation.</InApp>
        </Section>

        <Section title="DFA minimization">
          <p>Minimization reduces a DFA to its <b>minimal DFA</b>, the one with the fewest states. Two states are <b>equivalent</b> when no string can tell them apart (from both, the same strings lead to a final state). Equivalent states are merged.</p>
        </Section>

        <Section title="Method 1: partitioning (equivalence theorem)">
          <ol className="mb-2 list-decimal pl-5">
            <li>Eliminate dead states and inaccessible states.</li>
            <li>Draw the transition table.</li>
            <li><Math>P0</Math> = {'{non-final states}'}, {'{final states}'}.</li>
            <li><Math>Pk</Math>: split each block of <Math>P(k−1)</Math> when two of its states go to different blocks on some symbol.</li>
            <li>Repeat until <Math>Pk = P(k−1)</Math>.</li>
            <li>States in the same block are equivalent: merge them (for example <Math>A</Math> and <Math>C</Math> become <Math>AC</Math>).</li>
          </ol>
          <InApp>the <Link className="text-brand-600 underline" to="/minimization">Minimization</Link> page lists “0 Equivalence”, “1 Equivalence”, … for your DFA, exactly like the lecture examples.</InApp>
        </Section>

        <Section title="Method 2: table filling (Myhill–Nerode)">
          <ol className="mb-2 list-decimal pl-5">
            <li>Make a table of all pairs of states.</li>
            <li>Mark every pair with one final and one non-final state.</li>
            <li>Mark <Math>(p, q)</Math> if some symbol <Math>a</Math> leads to an already-marked pair <Math>(δ(p,a), δ(q,a))</Math>. Repeat until nothing new is marked.</li>
            <li>Unmarked pairs are equivalent and are merged.</li>
          </ol>
          <InApp>the same page runs this method too and confirms that it finds the same equivalent states as Method 1.</InApp>
        </Section>
      </div>
    </>
  )
}
