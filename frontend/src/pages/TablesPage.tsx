import { Gate, PageHeader, Section } from '../components/Common'
import TransitionTable from '../components/TransitionTable'

export default function TablesPage() {
  return (
    <>
      <PageHeader title="Transition tables" subtitle="→ marks the start state, * marks final states. Copy a table to paste into Word or Excel, or download it as CSV." />
      <Gate>
        {(data) => (
          <>
            <Section title="NFA"><TransitionTable view={data.nfa} title="NFA transition table" fileName="nfa-transition-table.csv" /></Section>
            <Section title="DFA">
              <TransitionTable view={data.dfa} title="DFA transition table" fileName="dfa-transition-table.csv"
                detail={(id) => { const m = data.dfa.states.find((s) => s.id === id)?.members ?? []; return m.length ? `{${m.join(', ')}}` : 'φ' }} detailHeader="NFA states" />
            </Section>
            <Section title="Minimized DFA">
              <TransitionTable view={data.minimization.minimized} title="Minimized DFA transition table" fileName="minimized-dfa-transition-table.csv"
                detail={(id) => `{${(data.minimization.minimized.states.find((s) => s.id === id)?.members ?? []).join(', ')}}`} detailHeader="Merged states" />
            </Section>
          </>
        )}
      </Gate>
    </>
  )
}
