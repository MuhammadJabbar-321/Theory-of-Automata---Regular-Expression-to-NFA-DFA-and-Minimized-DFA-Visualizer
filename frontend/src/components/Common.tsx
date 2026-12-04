import { AlertCircle, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useAutomata } from '../context/AutomataContext'
import ExpressionSearch from './ExpressionSearch'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="muted mt-1 max-w-3xl">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

export function Section({ title, hint, actions, children }: { title: string; hint?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card mb-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-200 px-5 py-3 dark:border-ink-700">
        <div>
          <h2 className="h2">{title}</h2>
          {hint && <p className="muted mt-0.5">{hint}</p>}
        </div>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

/**
 * Shown on every page that needs the automata.
 * Until the project expression has been entered in the search bar, it asks for it instead.
 */
export function Gate({ children, prompt = true }: {
  children: (data: NonNullable<ReturnType<typeof useAutomata>['data']>) => ReactNode
  prompt?: boolean
}) {
  const { data, loading, error, reload, unlocked } = useAutomata()
  if (!unlocked) {
    if (!prompt) return null
    return (
      <div className="card p-6 sm:p-8">
        <h2 className="h2">Enter your regular expression to begin</h2>
        <p className="muted mb-4 mt-1 max-w-2xl">Type the regular expression of your project below. This website works only on that expression.</p>
        <ExpressionSearch autoFocus />
      </div>
    )
  }
  if (data) return <>{children(data)}</>
  if (loading) {
    return (
      <div className="card flex items-center justify-center gap-2 p-12 text-ink-500"><Loader2 className="animate-spin" size={18} />Building automata…</div>
    )
  }
  return (
    <div className="card p-10 text-center">
      <AlertCircle className="mx-auto mb-3 text-ink-400" size={28} />
      <h2 className="h2">Could not load the automata</h2>
      <p className="muted mx-auto mt-1 max-w-md">{error ? error.message : 'Waiting for the backend.'}</p>
      <button className="btn-primary mt-4" onClick={() => void reload()}>Try again</button>
    </div>
  )
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div>
      <div className="text-xs text-ink-500 dark:text-ink-400">{label}</div>
      <div className="text-2xl font-semibold tabular-nums text-ink-900 dark:text-white">{value}</div>
      {note && <div className="text-xs text-ink-500 dark:text-ink-400">{note}</div>}
    </div>
  )
}
