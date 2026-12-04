"""Plain data structures for NFAs and DFAs (shared by all algorithms)."""
from __future__ import annotations

from dataclasses import dataclass, field

DEAD_LABEL = "φ"


@dataclass
class NFA:
    """NFA in which every transition reads exactly one input symbol.

    States are integers; the display name of state i is ``q{i}``.  There is one start
    state and a SET of accepting states.
    """

    states: list[int]
    alphabet: list[str]
    transitions: dict[int, dict[str, set[int]]]
    start: int
    accepting: set[int]

    def targets(self, state: int, symbol: str) -> set[int]:
        return self.transitions.get(state, {}).get(symbol, set())

    @staticmethod
    def name(state: int) -> str:
        return f"q{state}"

    def names(self, states) -> list[str]:
        """Sorted display names for a collection of states."""
        return [self.name(s) for s in sorted(states)]


@dataclass
class DFA:
    """Deterministic automaton. ``transitions[state][symbol]`` is a single state.

    ``members`` explains what each state stands for: the NFA states for a subset-
    construction DFA, or the merged DFA states for a minimized DFA.
    """

    states: list[str]
    alphabet: list[str]
    transitions: dict[str, dict[str, str]]
    start: str
    accepting: set[str]
    members: dict[str, list[str]] = field(default_factory=dict)

    def step(self, state: str, symbol: str) -> str | None:
        return self.transitions.get(state, {}).get(symbol)

    def is_complete(self) -> bool:
        return all(self.step(s, a) is not None for s in self.states for a in self.alphabet)

    def dead_states(self) -> set[str]:
        """States from which NO accepting state can be reached (trap states)."""
        reverse: dict[str, set[str]] = {s: set() for s in self.states}
        for src, row in self.transitions.items():
            for dst in row.values():
                reverse[dst].add(src)
        alive = set(self.accepting)
        stack = list(alive)
        while stack:
            for pred in reverse[stack.pop()]:
                if pred not in alive:
                    alive.add(pred)
                    stack.append(pred)
        return set(self.states) - alive
