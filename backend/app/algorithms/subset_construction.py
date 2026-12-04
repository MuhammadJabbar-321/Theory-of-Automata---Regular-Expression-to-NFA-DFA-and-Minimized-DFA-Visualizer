"""Subset (powerset) construction: NFA -> DFA.

Each DFA state is a SET of NFA states.  Starting from {start} we repeatedly
compute, for every input symbol a,

        T = move(S, a)

and add T as a new DFA state if it has not been seen.  A DFA state is accepting
when its subset contains at least one NFA accepting state.  The empty subset becomes
the dead (trap) state φ so the resulting DFA is complete.
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from typing import Iterable

from app.algorithms.automata import DEAD_LABEL, DFA, NFA
from app.core.config import MAX_DFA_STATES
from app.core.errors import StateLimitError


def move(nfa: NFA, states: Iterable[int], symbol: str) -> frozenset[int]:
    """States reachable from ``states`` by ONE transition labelled ``symbol``."""
    result: set[int] = set()
    for state in states:
        result |= nfa.targets(state, symbol)
    return frozenset(result)


@dataclass
class SubsetStep:
    kind: str  # "start" | "transition"
    source: str | None  # DFA state being expanded
    symbol: str | None
    move_set: list[str]  # NFA state names after move()
    target: str  # DFA state name of the result
    is_new: bool
    description: str


@dataclass
class SubsetResult:
    dfa: DFA
    steps: list[SubsetStep]
    subsets: dict[str, frozenset[int]]  # DFA state name -> NFA states


def _label(index: int) -> str:
    """A, B, ..., Z, A1, B1, ... (dead state uses φ and consumes no letter)."""
    letter = chr(ord("A") + index % 26)
    return letter if index < 26 else f"{letter}{index // 26}"


def convert_nfa_to_dfa(nfa: NFA) -> SubsetResult:
    """Convert an NFA to a complete DFA with the subset construction."""
    names: dict[frozenset[int], str] = {}
    order: list[frozenset[int]] = []
    steps: list[SubsetStep] = []

    def name_of(subset: frozenset[int]) -> tuple[str, bool]:
        if subset in names:
            return names[subset], False
        if len(order) >= MAX_DFA_STATES:
            raise StateLimitError(f"The DFA would need more than {MAX_DFA_STATES} states; simplify the expression.")
        names[subset] = DEAD_LABEL if not subset else _label(sum(1 for s in order if s))
        order.append(subset)
        return names[subset], True

    start_set = frozenset({nfa.start})
    start_name, _ = name_of(start_set)
    steps.append(SubsetStep(
        kind="start", source=None, symbol=None,
        move_set=nfa.names(start_set), target=start_name, is_new=True,
        description=f"Steps 1-2: Q' = φ initially; add the NFA start state: {start_name} = "
                    f"{{{', '.join(nfa.names(start_set))}}}.",
    ))

    transitions: dict[str, dict[str, str]] = {}
    queue: deque[frozenset[int]] = deque([start_set])
    while queue:
        current = queue.popleft()
        current_name = names[current]
        transitions[current_name] = {}
        for symbol in nfa.alphabet:
            moved = move(nfa, current, symbol)
            target_name, is_new = name_of(moved)
            if is_new:
                queue.append(moved)
            transitions[current_name][symbol] = target_name
            note = "(new set, added to Q')" if is_new else "(already in Q')"
            fmt = lambda xs: "{" + ", ".join(nfa.names(xs)) + "}" if xs else "φ"  # noqa: E731
            steps.append(SubsetStep(
                kind="transition", source=current_name, symbol=symbol,
                move_set=nfa.names(moved), target=target_name, is_new=is_new,
                description=f"Step 3: δ({current_name}, {symbol}) = {fmt(moved)} → {target_name} {note}.",
            ))

    # Keep the dead state last in tables for readability.
    ordered = [s for s in order if s] + [s for s in order if not s]
    state_names = [names[s] for s in ordered]
    accepting = {names[s] for s in order if s & nfa.accepting}
    dfa = DFA(
        states=state_names,
        alphabet=list(nfa.alphabet),
        transitions=transitions,
        start=start_name,
        accepting=accepting,
        members={names[s]: nfa.names(s) for s in order},
    )
    return SubsetResult(dfa=dfa, steps=steps, subsets={names[s]: s for s in order})
