"""DFA minimization exactly as taught in class (Week 5), written from scratch.

METHOD 1 - Equivalence theorem (partitioning)               [primary: builds the minimal DFA]
    Step 1  Eliminate dead states and inaccessible (unreachable) states.
    Step 2  Draw the transition table.
    Step 3  P0 = { non-final states } , { final states }.
    Step 4  Pk: inside every block of P(k-1), split states whose transitions lead to
            different blocks.
    Step 5  Repeat until Pk = P(k-1).
    Step 6  States in the same block are equivalent: merge them (name "AC", "BDGI", ...).

METHOD 2 - Table-filling (Myhill-Nerode)                    [cross-check]
    Mark pairs (final, non-final); then mark (p, q) when some symbol leads to a marked
    pair; unmarked pairs are equivalent.  Run on the complete DFA (trap state included).

Both methods must find the same equivalent states; ``methods_agree`` records that.
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field
from itertools import combinations

from app.algorithms.automata import DEAD_LABEL, DFA


@dataclass
class MarkedPair:
    first: str
    second: str
    round: int
    symbol: str | None
    successors: tuple[str, str] | None
    distinguisher: str  # "ε" = the empty string
    reason: str


@dataclass
class MinimizationRound:
    index: int
    description: str
    marked: list[MarkedPair]


@dataclass
class PartitionStep:
    k: int
    blocks: list[list[str]]
    signatures: dict[str, list[str]]  # state -> block number (1-based, in P(k-1)) reached on each symbol; "φ" = none
    stable: bool  # True when Pk = P(k-1) (stop)
    note: str


@dataclass
class MergeGroup:
    name: str
    members: list[str]


@dataclass
class MinimizationResult:
    original: DFA  # reachable + complete DFA (used by table-filling and shown as "before")
    live: DFA  # after eliminating dead states (Step 1): the DFA that is partitioned
    minimized: DFA
    removed_unreachable: list[str]
    removed_dead: list[str]
    added_dead_state: bool
    partition_steps: list[PartitionStep]
    rounds: list[MinimizationRound]  # table-filling
    equivalent_pairs: list[tuple[str, str]]
    groups: list[MergeGroup]
    methods_agree: bool
    state_map: dict[str, str] = field(default_factory=dict)  # original state -> minimized state name


def remove_unreachable(dfa: DFA) -> tuple[DFA, list[str]]:
    """Keep only states reachable from the start state (breadth-first order)."""
    seen = [dfa.start]
    queue = deque([dfa.start])
    while queue:
        current = queue.popleft()
        for symbol in dfa.alphabet:
            nxt = dfa.step(current, symbol)
            if nxt is not None and nxt not in seen:
                seen.append(nxt)
                queue.append(nxt)
    removed = [s for s in dfa.states if s not in seen]
    kept = DFA(
        states=seen, alphabet=list(dfa.alphabet),
        transitions={s: dict(dfa.transitions.get(s, {})) for s in seen},
        start=dfa.start, accepting={s for s in dfa.accepting if s in seen},
        members={s: dfa.members.get(s, [s]) for s in seen},
    )
    return kept, removed


def complete_dfa(dfa: DFA) -> tuple[DFA, bool]:
    """Add a trap state if any transition is undefined; return (dfa, was_added)."""
    if dfa.is_complete():
        return dfa, False
    dead = DEAD_LABEL
    while dead in dfa.states:
        dead += "'"
    transitions = {s: dict(row) for s, row in dfa.transitions.items()}
    for state in dfa.states:
        row = transitions.setdefault(state, {})
        for symbol in dfa.alphabet:
            row.setdefault(symbol, dead)
    transitions[dead] = {symbol: dead for symbol in dfa.alphabet}
    members = dict(dfa.members)
    members[dead] = []
    return DFA(dfa.states + [dead], list(dfa.alphabet), transitions, dfa.start, set(dfa.accepting), members), True


def remove_dead(dfa: DFA) -> tuple[DFA, list[str]]:
    """Step 1b: delete trap states (no accepting state reachable). Transitions into them disappear."""
    dead = dfa.dead_states()
    dead.discard(dfa.start)  # never delete the start state (only matters for an empty language)
    keep = [s for s in dfa.states if s not in dead]
    live = DFA(
        states=keep, alphabet=list(dfa.alphabet),
        transitions={s: {a: t for a, t in dfa.transitions.get(s, {}).items() if t not in dead} for s in keep},
        start=dfa.start, accepting={s for s in dfa.accepting if s in keep},
        members={s: dfa.members.get(s, []) for s in keep},
    )
    return live, [s for s in dfa.states if s in dead]


def partition_refinement(live: DFA) -> list[PartitionStep]:
    """Steps 3-5: P0, P1, ... until Pk = P(k-1)."""
    finals = [s for s in live.states if s in live.accepting]
    others = [s for s in live.states if s not in live.accepting]
    blocks = [b for b in (others, finals) if b]
    steps = [PartitionStep(0, [list(b) for b in blocks], {}, False,
                           "P0: the non-final states and the final states.")]
    k = 0
    while True:
        k += 1
        index = {s: i for i, b in enumerate(blocks) for s in b}
        signatures: dict[str, list[str]] = {}
        refined: list[list[str]] = []
        for block in blocks:
            groups: dict[tuple[int, ...], list[str]] = {}
            for state in block:
                targets = [live.step(state, a) for a in live.alphabet]
                key = tuple(index[t] if t is not None else -1 for t in targets)
                signatures[state] = [str(i + 1) if i >= 0 else "φ" for i in key]
                groups.setdefault(key, []).append(state)
            refined.extend(groups.values())
        stable = len(refined) == len(blocks)
        steps.append(PartitionStep(
            k, [list(b) for b in refined], signatures, stable,
            f"P{k} = P{k - 1}: no block split, so stop." if stable
            else f"P{k}: states of a block whose transitions reach different blocks of P{k - 1} are separated.",
        ))
        if stable:
            return steps
        blocks = refined


def _table_filling(work: DFA) -> tuple[list[MinimizationRound], dict[tuple[str, str], MarkedPair]]:
    states = work.states
    index = {s: i for i, s in enumerate(states)}

    def key(a: str, b: str) -> tuple[str, str]:
        return (a, b) if index[a] < index[b] else (b, a)

    marked: dict[tuple[str, str], MarkedPair] = {}
    first_round: list[MarkedPair] = []
    for a, b in combinations(states, 2):
        if (a in work.accepting) != (b in work.accepting):
            fin, non = (a, b) if a in work.accepting else (b, a)
            pair = MarkedPair(a, b, 0, None, None, "ε", f"{fin} is final and {non} is not (the empty string separates them).")
            marked[(a, b)] = pair
            first_round.append(pair)
    rounds = [MinimizationRound(0, "Mark every pair of one final and one non-final state.", first_round)]
    number = 0
    while True:
        number += 1
        new_marks: list[MarkedPair] = []
        for a, b in combinations(states, 2):
            if (a, b) in marked:
                continue
            for symbol in work.alphabet:
                succ = key(work.step(a, symbol), work.step(b, symbol))  # type: ignore[arg-type]
                if succ[0] != succ[1] and succ in marked:
                    previous = marked[succ].distinguisher
                    new_marks.append(MarkedPair(
                        a, b, number, symbol, succ, symbol + ("" if previous == "ε" else previous),
                        f"On '{symbol}' they go to ({succ[0]}, {succ[1]}), which is already marked."))
                    break
        if not new_marks:
            return rounds, marked
        for pair in new_marks:  # applied after the scan, so round k depends only on earlier rounds
            marked[(pair.first, pair.second)] = pair
        rounds.append(MinimizationRound(number, "Mark pairs that reach an already-marked pair in one step.", new_marks))


def minimize_dfa(dfa: DFA) -> MinimizationResult:
    """Minimize ``dfa`` with the partition method and cross-check with table-filling."""
    reachable, removed_unreachable = remove_unreachable(dfa)  # Step 1a
    live, removed_dead = remove_dead(reachable)  # Step 1b
    steps = partition_refinement(live)  # Steps 3-5

    order = {s: i for i, s in enumerate(live.states)}
    final_blocks = sorted(steps[-1].blocks, key=lambda b: min(order[s] for s in b))
    groups: list[MergeGroup] = []
    state_map: dict[str, str] = {}
    for block in final_blocks:  # Step 6: merge
        name = "".join(block) if all(len(s) == 1 for s in block) else ",".join(block)
        groups.append(MergeGroup(name, list(block)))
        for s in block:
            state_map[s] = name
    for s in removed_dead:
        state_map[s] = "(removed)"

    transitions = {}
    for g in groups:
        row = {}
        for a in live.alphabet:
            target = live.step(g.members[0], a)
            if target is not None:
                row[a] = state_map[target]
        transitions[g.name] = row
    minimized = DFA(
        states=[g.name for g in groups], alphabet=list(live.alphabet), transitions=transitions,
        start=state_map[live.start], accepting={state_map[s] for s in live.accepting},
        members={g.name: list(g.members) for g in groups},
    )

    # ---- Method 2: table filling on the complete DFA -------------------------------------
    work, added_dead = complete_dfa(reachable)
    rounds, marked = _table_filling(work)
    equivalent_pairs = [(a, b) for a, b in combinations(work.states, 2) if (a, b) not in marked]
    agree = True
    for a, b in combinations(live.states, 2):
        same_block = state_map[a] == state_map[b]
        agree &= same_block == ((a, b) not in marked)
    return MinimizationResult(work, live, minimized, removed_unreachable, removed_dead, added_dead,
                              steps, rounds, equivalent_pairs, groups, agree, state_map)
