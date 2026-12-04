"""Language-equivalence check for two DFAs (product construction)."""
from __future__ import annotations

from collections import deque

from app.algorithms.automata import DFA


def find_difference(first: DFA, second: DFA) -> str | None:
    """Return a shortest string accepted by exactly one DFA, or None if the languages are equal.

    Walks the product automaton; a missing transition is treated as a rejecting trap.
    """
    alphabet = sorted(set(first.alphabet) | set(second.alphabet))
    start = (first.start, second.start)
    seen = {start}
    queue: deque[tuple[tuple[str | None, str | None], str]] = deque([(start, "")])
    while queue:
        (a, b), word = queue.popleft()
        a_accepts = a is not None and a in first.accepting
        b_accepts = b is not None and b in second.accepting
        if a_accepts != b_accepts:
            return word
        for symbol in alphabet:
            nxt = (first.step(a, symbol) if a is not None else None,
                   second.step(b, symbol) if b is not None else None)
            if nxt not in seen:
                seen.add(nxt)
                queue.append((nxt, word + symbol))
    return None


def are_equivalent(first: DFA, second: DFA) -> bool:
    return find_difference(first, second) is None
