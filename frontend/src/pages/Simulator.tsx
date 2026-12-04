import { CheckCircle2, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import AutomatonDiagram from '../components/AutomatonDiagram'
import { Gate, PageHeader, Section } from '../components/Common'
import { DEFAULT_TEST_STRINGS, useAutomata } from '../context/AutomataContext'
import { api } from '../services/api'
import type { ConvertResult, SimulationResult } from '../types/api'

function Verdict({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`badge ${ok ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
      {label} {ok ? 'accepted' : 'rejected'}
    </span>
  )
}

function SimulatorBody({ data }: { data: ConvertResult }) {
  const { testStrings, setTestStrings, notify } = useAutomata()
  const [text, setText] = useState(testStrings.join('\n'))
  const [results, setResults] = useState<SimulationResult[]>([])
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState(0)
  const [machine, setMachine] = useState<'dfa' | 'min'>('min')
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)

  const run = useCallback(async () => {
    const strings = text.split('\n').map((s) => s.trim()).filter((s) => s.length > 0)
    if (strings.length === 0) { notify('info', 'Enter at least one string (use ε for the empty string).'); return }
    setBusy(true)
    try {
      const out = await api.simulate(strings)
      setResults(out)
      setTestStrings(strings)
      setSelected(0)
      setStep(out[0] ? (machine === 'dfa' ? out[0].dfa.steps.length : out[0].min_dfa.steps.length) : 0)
      setPlaying(false)
    } catch (e) {
      notify('error', e instanceof Error ? e.message : 'Simulation failed.')
    } finally {
      setBusy(false)
    }
  }, [text, machine, notify, setTestStrings])

  // Run the sample strings once when the page opens.
  useEffect(() => { void run() }, [data.expression]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = results[selected]
  const trace = current ? (machine === 'dfa' ? current.dfa : current.min_dfa) : undefined
  const view = machine === 'dfa' ? data.dfa : data.minimization.minimized

  const choose = (index: number, m = machine) => {
    setSelected(index)
    setPlaying(false)
    const r = results[index]
    setStep(r ? (m === 'dfa' ? r.dfa.steps.length : r.min_dfa.steps.length) : 0)
  }

  useEffect(() => {
    if (!playing || !trace) return
    if (step >= trace.steps.length) { setPlaying(false); return }
    const timer = window.setTimeout(() => setStep((s) => s + 1), 750)
    return () => window.clearTimeout(timer)
  }, [playing, step, trace])

  const highlight = useMemo(() => {
    if (!trace) return undefined
    const done = trace.steps.slice(0, step)
    const reached = done.filter((s) => s.target !== null)
    return {
      currentState: reached.length ? reached[reached.length - 1].target! : view.start,
      visitedStates: [view.start, ...reached.map((s) => s.target!)],
      activeEdges: reached.map((s) => ({ source: s.source, target: s.target!, symbol: s.symbol })),
    }
  }, [trace, step, view.start])

  const finished = trace !== undefined && step >= trace.steps.length

  return (
    <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
      <div>
        <Section title="Test strings" hint="One string per line. Type ε for the empty string.">
          <textarea className="input h-44 resize-y" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Test strings, one per line" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={run} disabled={busy}><Play size={15} />{busy ? 'Running…' : 'Run strings'}</button>
            <button className="btn-secondary" onClick={() => setText(DEFAULT_TEST_STRINGS.join('\n'))}>Use sample strings</button>
          </div>
        </Section>
        <div className="card overflow-hidden">
          <div className="border-b border-ink-200 px-4 py-2.5 text-sm font-semibold dark:border-ink-700">Results ({results.length})</div>
          {results.length === 0 ? (
            <p className="muted p-4">Run some strings to see the results here.</p>
          ) : (
            <ul className="max-h-[26rem] divide-y divide-ink-100 overflow-auto dark:divide-ink-800">
              {results.map((r, i) => (
                <li key={i}>
                  <button onClick={() => choose(i)} className={`flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-ink-50 dark:hover:bg-ink-800 ${i === selected ? 'bg-brand-50 dark:bg-brand-700/20' : ''}`}>
                    {r.dfa.accepted ? <CheckCircle2 size={16} className="shrink-0 text-emerald-600" /> : <XCircle size={16} className="shrink-0 text-red-600" />}
                    <code className="flex-1 truncate text-sm">{r.input || 'ε'}</code>
                    <span className="text-xs font-medium">{r.dfa.accepted ? 'ACCEPTED' : 'REJECTED'}</span>
                    {!r.consistent && <span className="badge bg-red-600 text-white">mismatch</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div>
        {!current || !trace ? (
          <div className="card p-10 text-center text-ink-500">Select a result to see the step-by-step run.</div>
        ) : (
          <>
            <Section title={`Input: ${current.input || 'ε (empty string)'}`} actions={
              <div role="tablist" aria-label="Automaton" className="inline-flex rounded-md border border-ink-200 p-0.5 dark:border-ink-700">
                {(['dfa', 'min'] as const).map((m) => (
                  <button key={m} role="tab" aria-selected={machine === m} onClick={() => { setMachine(m); choose(selected, m) }}
                    className={`rounded px-3 py-1 text-sm ${machine === m ? 'bg-brand-600 text-white' : 'text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800'}`}>{m === 'dfa' ? 'DFA' : 'Minimized DFA'}</button>
                ))}
              </div>
            }>
              <div className="mb-3 flex flex-wrap gap-2">
                <Verdict ok={current.nfa_accepted} label="NFA" />
                <Verdict ok={current.dfa.accepted} label="DFA" />
                <Verdict ok={current.min_dfa.accepted} label="Minimized DFA" />
                {current.consistent
                  ? <span className="badge bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200">all three agree</span>
                  : <span className="badge bg-red-600 text-white">the automata disagree</span>}
              </div>
              <pre className="overflow-x-auto rounded-md bg-ink-50 p-3 text-[13px] leading-6 dark:bg-ink-800">
                {trace.steps.length === 0 && `Start state ${view.start} (empty input)\n`}
                {trace.steps.map((s, i) => (
                  <div key={i} className={i < step ? '' : 'opacity-35'}>
                    {s.source} --{s.symbol}--&gt; {s.target ?? '✗ (no transition)'}
                  </div>
                ))}
                <div className={`mt-1 font-semibold ${finished ? (trace.accepted ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400') : 'opacity-35'}`}>
                  {trace.message}
                </div>
              </pre>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button className="btn-secondary !px-2.5" onClick={() => { setStep(0); setPlaying(false) }} aria-label="Reset"><RotateCcw size={15} /></button>
                <button className="btn-secondary !px-2.5" onClick={() => { setStep((s) => Math.max(0, s - 1)); setPlaying(false) }} disabled={step === 0} aria-label="Previous step"><ChevronLeft size={15} /></button>
                <button className="btn-secondary !px-2.5" onClick={() => { setStep((s) => Math.min(trace.steps.length, s + 1)); setPlaying(false) }} disabled={finished} aria-label="Next step"><ChevronRight size={15} /></button>
                <button className="btn-primary" onClick={() => { if (finished) setStep(0); setPlaying((p) => !p) }} disabled={trace.steps.length === 0}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? 'Pause' : 'Play'}</button>
                <span className="muted ml-1">Step {step} / {trace.steps.length}</span>
              </div>
            </Section>
            <div className="card p-4">
              <AutomatonDiagram view={view} height={520} hideDead={false} highlight={highlight} exportName={`${machine}-simulation`} />
              <p className="muted mt-2">Amber = state reached after the current step; amber edges = path taken so far. The dead state is shown here so rejected paths stay visible.</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function Simulator() {
  return (
    <>
      <PageHeader title="String simulator" subtitle="Test any strings on your expression. Each one is checked on the NFA, the DFA and the minimal DFA — all three must agree." />
      <Gate>{(data) => <SimulatorBody data={data} />}</Gate>
    </>
  )
}
