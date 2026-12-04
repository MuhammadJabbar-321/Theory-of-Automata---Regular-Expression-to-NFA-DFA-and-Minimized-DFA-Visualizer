import { Download, FileText, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { Gate, PageHeader, Section } from '../components/Common'
import { useAutomata } from '../context/AutomataContext'
import { api } from '../services/api'
import { downloadBlob, downloadCsv } from '../utils/csv'

export default function ReportPage() {
  const { testStrings, notify } = useAutomata()
  const [busy, setBusy] = useState(false)

  const makePdf = async () => {
    setBusy(true)
    try {
      downloadBlob('automata-studio-report.pdf', await api.report(testStrings))
      notify('success', 'PDF report downloaded.')
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Could not create the report.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Report & export" subtitle="Everything in the report is generated from the real algorithm output for the current expression." />
      <Gate>
        {(data) => (
          <>
            <Section title="PDF project report" hint="Landscape A4, ready to attach to your submission.">
              <ul className="mb-4 list-disc space-y-1 pl-5 text-sm">
                <li>Project details, the expression <code>{data.expression}</code>, its alphabet, grammar and syntax tree</li>
                <li>NFA construction steps, NFA transition table and NFA diagram</li>
                <li>Subset construction steps, DFA ↔ NFA state mapping, DFA table and diagram</li>
                <li>Partitions P0, P1, … (class method), table-filling cross-check, merged states, before/after tables and the minimal DFA diagram</li>
                <li>Results for the {testStrings.length} test string{testStrings.length === 1 ? '' : 's'} from the simulator: <code className="break-all">{testStrings.map((s) => s || 'ε').join(', ')}</code></li>
                <li>Mapping from automata theory to the source files</li>
              </ul>
              <button className="btn-primary" onClick={() => makePdf()} disabled={busy}>
                {busy ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}{busy ? 'Generating PDF…' : 'Download PDF report'}
              </button>
            </Section>
            <Section title="Transition tables (CSV)" hint="Opens in Excel; includes start and final columns.">
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary" onClick={() => downloadCsv('nfa-transition-table.csv', data.nfa)}><Download size={15} />NFA</button>
                <button className="btn-secondary" onClick={() => downloadCsv('dfa-transition-table.csv', data.dfa)}><Download size={15} />DFA</button>
                <button className="btn-secondary" onClick={() => downloadCsv('minimized-dfa-transition-table.csv', data.minimization.minimized)}><Download size={15} />Minimized DFA</button>
              </div>
            </Section>
            <Section title="Diagram images" hint="Open the Visualizer and use the PNG / SVG buttons in the top-right corner of any diagram.">
              <p className="muted">Exported images always have a white background so they can be pasted into a Word report or slides.</p>
            </Section>
          </>
        )}
      </Gate>
    </>
  )
}
