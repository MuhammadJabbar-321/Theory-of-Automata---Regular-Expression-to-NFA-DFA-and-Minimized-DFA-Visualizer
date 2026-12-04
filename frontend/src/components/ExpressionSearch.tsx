import { AlertCircle, Info, Search } from 'lucide-react'
import { useState } from 'react'
import { useAutomata } from '../context/AutomataContext'
import { api, ApiError } from '../services/api'

/**
 * Search bar for the project's regular expression.
 * The backend decides: the correct expression unlocks the results, any other expression gets a message.
 */
export default function ExpressionSearch({ autoFocus = false }: { autoFocus?: boolean }) {
  const { unlock, unlocked, notify } = useAutomata()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const submit = async () => {
    setBusy(true)
    try {
      await api.check(text)
      setError(null)
      unlock()
      notify('success', 'Expression accepted. Automata are ready.')
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError('Something went wrong. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const unsupported = error?.type === 'unsupported_expression'
  const start = error?.type === 'syntax_error' && error.position ? error.position - 1 : -1
  const end = start >= 0 ? start + (error?.length ?? 1) : -1

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); void submit() }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            className="input !py-2.5 !pl-10 !text-base" value={text} autoFocus={autoFocus} spellCheck={false} autoComplete="off"
            aria-label="Enter the regular expression of your project" aria-invalid={!!error}
            placeholder="Enter the regular expression of your project…"
            onChange={(e) => { setText(e.target.value); if (error) setError(null) }}
          />
        </div>
        <button type="submit" className="btn-primary !py-2.5" disabled={busy}>{busy ? 'Checking…' : unlocked ? 'Check again' : 'Build automata'}</button>
      </form>

      {error && (
        <div role="alert" className={`mt-3 rounded-md border p-3 text-sm ${
          unsupported
            ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100'
            : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200'}`}>
          <div className="flex items-start gap-2">
            {unsupported ? <Info size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            <span>{error.message}</span>
          </div>
          {start >= 0 && start < text.length && (
            <pre className="mt-2 overflow-x-auto rounded bg-white/70 px-2 py-1 text-[13px] dark:bg-black/30">
              {text.slice(0, start)}<mark className="rounded bg-red-300 px-0.5 text-red-950">{text.slice(start, end)}</mark>{text.slice(end)}
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
