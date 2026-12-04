"""String simulation on DFAs (step by step) and on the NFA (acceptance only)."""
from __future__ import annotations

from dataclasses import dataclass, field

from app.algorithms.automata import DFA, NFA
from app.algorithms.subset_construction import move


@dataclass
class TraceStep:
    index: int
    source: str
    symbol: str
    target: str | None  # None when the symbol is not in the alphabet


@dataclass
class DfaTrace:
    input: str
    steps: list[TraceStep] = field(default_factory=list)
    accepted: bool = False
    final_state: str = ""
    message: str = ""


def simulate_dfa(dfa: DFA, text: str) -> DfaTrace:
    """Run ``text`` through the DFA, recording every transition."""
    trace = DfaTrace(input=text)
    state = dfa.start
    for index, symbol in enumerate(text, start=1):
        target = dfa.step(state, symbol)
        trace.steps.append(TraceStep(index, state, symbol, target))
        if target is None:
            trace.final_state = state
            if symbol in dfa.alphabet:
                trace.message = (f"No transition from {state} on '{symbol}' (it would go to the dead/trap "
                                 f"state φ) → REJECTED.")
            else:
                trace.message = (f"Symbol '{symbol}' is not in the alphabet "
                                 f"{{{', '.join(dfa.alphabet)}}} → REJECTED.")
            return trace
        state = target
    trace.final_state = state
    trace.accepted = state in dfa.accepting
    if trace.accepted:
        trace.message = f"{state} is an accepting state → ACCEPTED."
    else:
        trace.message = f"{state} is not an accepting state → REJECTED."
    return trace


def nfa_accepts(nfa: NFA, text: str) -> bool:
    """Direct NFA simulation (tracks the SET of current states) - used to cross-check the DFA."""
    current = frozenset({nfa.start})
    for symbol in text:
        if symbol not in nfa.alphabet:
            return False
        current = move(nfa, current, symbol)
        if not current:
            return False
    return bool(current & nfa.accepting)
