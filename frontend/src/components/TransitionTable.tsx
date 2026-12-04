import { Copy, Download } from 'lucide-react'
import { useAutomata } from '../context/AutomataContext'
import type { AutomatonView } from '../types/api'
import { cellText, copyText, downloadCsv, tableToMatrix, toTsv } from '../utils/csv'

interface Props {
  view: AutomatonView
  title: string
  fileName: string
  /** Optional extra text per state, e.g. the NFA states a DFA state stands for. */
  detail?: (stateId: string) => string | undefined
  detailHeader?: string
  /** Optional highlight (e.g. merged states) - returns a short label for the badge column. */
  mergedInto?: (stateId: string) => string | undefined
}

export default function TransitionTable({ view, title, fileName, detail, detailHeader, mergedInto }: Props) {
  const { notify } = useAutomata()
  const stateById = new Map(view.states.map((s) => [s.id, s]))

  const onCopy = async () => {
    const ok = await copyText(toTsv(tableToMatrix(view)))
    notify(ok ? 'success' : 'error', ok ? `${title} copied to clipboard.` : 'Copy failed.')
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <div className="flex gap-2">
          <button className="btn-secondary !px-2.5 !py-1.5" onClick={onCopy}><Copy size={14} />Copy</button>
          <button className="btn-secondary !px-2.5 !py-1.5" onClick={() => { downloadCsv(fileName, view); notify('success', `${fileName} downloaded.`) }}><Download size={14} />CSV</button>
        </div>
      </div>
      <div className="max-h-[28rem] overflow-auto rounded-md border border-ink-200 dark:border-ink-700">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="th">State</th>
              {view.table.columns.map((c) => (
                <th key={c} className="th font-mono">{c}</th>
              ))}
              {detail && <th className="th">{detailHeader ?? 'Details'}</th>}
              {mergedInto && <th className="th">Merged into</th>}
            </tr>
          </thead>
          <tbody>
            {view.table.rows.map((row) => {
              const state = stateById.get(row.state)
              return (
                <tr key={row.state} className={row.is_start ? 'bg-emerald-50/60 dark:bg-emerald-950/30' : ''}>
                  <td className="td whitespace-nowrap">
                    <span className="font-semibold">{row.state}</span>{' '}
                    {row.is_start && <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200" title="Start state">→ start</span>}{' '}
                    {row.is_final && <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-700/30 dark:text-brand-100" title="Final (accepting) state">* final</span>}{' '}
                    {state?.is_dead && <span className="badge bg-ink-200 text-ink-700 dark:bg-ink-700 dark:text-ink-200" title="Dead / trap state">dead</span>}
                  </td>
                  {view.table.columns.map((c) => (
                    <td key={c} className="td">{cellText(view.kind, row.cells[c] ?? [])}</td>
                  ))}
                  {detail && <td className="td text-ink-500">{detail(row.state)}</td>}
                  {mergedInto && <td className="td">{mergedInto(row.state)}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
