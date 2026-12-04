import copy from 'copy-to-clipboard'
import { saveAs } from 'file-saver'
import Papa from 'papaparse'
import type { AutomatonView } from '../types/api'

/** Text shown inside one transition-table cell. NFA cells are sets, DFA cells a single state. */
export function cellText(kind: AutomatonView['kind'], targets: string[]): string {
  if (targets.length === 0) return 'φ'
  return kind === 'nfa' ? `{${targets.join(', ')}}` : targets[0]
}

/** Table as a matrix of strings: State, Start, Final, then one column per symbol. */
export function tableToMatrix(view: AutomatonView): string[][] {
  const header = ['State', 'Start', 'Final', ...view.table.columns]
  const rows = view.table.rows.map((row) => [
    row.state,
    row.is_start ? 'yes' : '',
    row.is_final ? 'yes' : '',
    ...view.table.columns.map((c) => cellText(view.kind, row.cells[c] ?? [])),
  ])
  return [header, ...rows]
}

export const toCsv = (matrix: string[][]): string => Papa.unparse(matrix, { newline: '\r\n' })

/** Tab separated text - pastes nicely into Word/Excel. */
export const toTsv = (matrix: string[][]): string => Papa.unparse(matrix, { delimiter: '\t', quotes: false, newline: '\n' })

export const downloadBlob = (filename: string, blob: Blob): void => saveAs(blob, filename)

/** BOM so Excel opens the Greek letters correctly. */
export const downloadCsv = (filename: string, view: AutomatonView): void =>
  downloadBlob(filename, new Blob(['\ufeff' + toCsv(tableToMatrix(view))], { type: 'text/csv;charset=utf-8' }))

export const copyText = async (text: string): Promise<boolean> => copy(text)
