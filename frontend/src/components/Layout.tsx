import { AlertCircle, BookOpen, CheckCircle2, FileText, GitBranch, Home, Layers, Menu, Moon, Network, PlayCircle, Regex, Sun, Table2, X, Minimize2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAutomata } from '../context/AutomataContext'

const NAV: { heading: string; items: { to: string; label: string; icon: ReactNode }[] }[] = [
  { heading: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: <Home size={16} /> }] },
  {
    heading: 'Build the automata',
    items: [
      { to: '/regex', label: 'Regular expression', icon: <Regex size={16} /> },
      { to: '/nfa', label: 'NFA', icon: <GitBranch size={16} /> },
      { to: '/dfa', label: 'DFA · Subset construction', icon: <Layers size={16} /> },
      { to: '/minimization', label: 'Minimization', icon: <Minimize2 size={16} /> },
    ],
  },
  {
    heading: 'Explore',
    items: [
      { to: '/visualizer', label: 'Visualizer', icon: <Network size={16} /> },
      { to: '/simulator', label: 'String simulator', icon: <PlayCircle size={16} /> },
      { to: '/tables', label: 'Transition tables', icon: <Table2 size={16} /> },
    ],
  },
  {
    heading: 'Learn & export',
    items: [
      { to: '/theory', label: 'Theory', icon: <BookOpen size={16} /> },
      { to: '/report', label: 'Report & export', icon: <FileText size={16} /> },
    ],
  },
]

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      <div className="flex items-center gap-2.5 px-2">
        <span className="grid h-8 w-8 place-items-center rounded-md bg-brand-600">
          <span className="block h-4 w-4 rounded-full border-2 border-white p-[2px]"><span className="block h-full w-full rounded-full border border-white" /></span>
        </span>
        <div>
          <div className="text-sm font-semibold leading-tight text-ink-900 dark:text-white">Automata Studio</div>
          <div className="text-[11px] leading-tight text-ink-500 dark:text-ink-400">Theory of Automata</div>
        </div>
      </div>
      {NAV.map((group) => (
        <div key={group.heading}>
          <div className="mb-1 px-2 text-xs font-medium text-ink-400">{group.heading}</div>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm ${
                      isActive
                        ? 'bg-brand-50 font-medium text-brand-700 dark:bg-brand-700/20 dark:text-brand-100'
                        : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'
                    }`
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-auto px-2 text-[11px] leading-snug text-ink-400">
        Muhammad Jabbar
        <br />
        Riphah International University
      </div>
    </nav>
  )
}

export default function Layout() {
  const { data, error, loading, unlocked, dark, toggleTheme } = useAutomata()
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-60 shrink-0 border-r border-ink-200 bg-white dark:border-ink-800 dark:bg-ink-900 lg:block">
        <Sidebar onNavigate={() => undefined} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white dark:bg-ink-900">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-ink-200 bg-white px-4 dark:border-ink-800 dark:bg-ink-900">
          <button className="btn-ghost -ml-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-ink-500 sm:inline">Regular expression</span>
            <code className="truncate rounded bg-ink-100 px-2 py-1 text-[13px] dark:bg-ink-800">{unlocked && data ? data.expression : 'not entered yet'}</code>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {loading ? (
              <span className="muted flex items-center gap-1.5"><span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />Loading…</span>
            ) : error ? (
              <span className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"><AlertCircle size={15} />Backend not reachable</span>
            ) : unlocked && data ? (
              <span className="hidden items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400 sm:flex"><CheckCircle2 size={15} />Pipeline ready</span>
            ) : null}
            <button className="btn-ghost" onClick={toggleTheme} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6"><Outlet /></div>
        </main>
      </div>

    </div>
  )
}

