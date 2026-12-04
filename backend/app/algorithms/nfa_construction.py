"""Regular expression AST -> NFA, using the position (First / Last / follow) construction.

Every symbol in the expression is numbered from left to right (positions 1..n) and
becomes one NFA state.  State q0 is the start state.  For every sub-expression we
compute

    nullable : can it match the empty string?
    First    : positions that can come first
    Last     : positions that can come last

and, while walking the tree bottom-up, we record which position may directly follow
which one:

    Symbol a :  a new position p;  First = Last = {p}
    R + S    :  First = First(R) ∪ First(S),  Last = Last(R) ∪ Last(S)
    R S      :  every p in Last(R) is followed by every q in First(S)
    R*       :  every p in Last(R) is followed by every q in First(R);  R* is nullable

A link "p is followed by q" is the NFA transition  p --letter(q)--> q.  The start state
q0 gets one transition for every position in First(whole expression), and the accepting
states are Last(whole expression) (plus q0 when the whole expression is nullable).

The builder also records one human-readable step per AST node so the UI can show
"intermediate construction steps".
"""
from __future__ import annotations

from dataclasses import dataclass

from app.algorithms.ast import Concat, Node, Star, Symbol, Union, alphabet_of, to_regex
from app.algorithms.automata import NFA


@dataclass
class ConstructionStep:
    index: int
    rule: str  # "symbol" | "union" | "concat" | "star" | "start"
    expression: str  # the sub-expression handled by this step
    first: list[str]  # state names
    last: list[str]  # state names
    nullable: bool
    new_states: list[int]
    transitions: list[tuple[int, str, int]]  # (source, symbol, target) added by this step
    description: str


@dataclass
class ConstructionResult:
    nfa: NFA
    steps: list[ConstructionStep]


@dataclass
class _Info:
    nullable: bool
    first: frozenset[int]
    last: frozenset[int]


class _Builder:
    def __init__(self) -> None:
        self.letter: dict[int, str] = {}  # position -> its symbol
        self.transitions: dict[int, dict[str, set[int]]] = {0: {}}
        self.steps: list[ConstructionStep] = []

    def _link(self, sources: frozenset[int], targets: frozenset[int]) -> list[tuple[int, str, int]]:
        """Add 'p followed by q' as the transition p --letter(q)--> q."""
        edges = []
        for p in sorted(sources):
            for q in sorted(targets):
                self.transitions[p].setdefault(self.letter[q], set()).add(q)
                edges.append((p, self.letter[q], q))
        return edges

    def _log(self, rule: str, node: Node | str, info: _Info, new: list[int],
             edges: list[tuple[int, str, int]], description: str) -> _Info:
        expression = node if isinstance(node, str) else to_regex(node)
        self.steps.append(ConstructionStep(
            index=len(self.steps) + 1, rule=rule, expression=expression,
            first=[NFA.name(x) for x in sorted(info.first)],
            last=[NFA.name(x) for x in sorted(info.last)], nullable=info.nullable,
            new_states=new, transitions=edges, description=description))
        return info

    def build(self, node: Node) -> _Info:
        q = NFA.name
        names = lambda xs: "{" + ", ".join(q(x) for x in sorted(xs)) + "}"  # noqa: E731
        match node:
            case Symbol(value):
                p = len(self.letter) + 1
                self.letter[p] = value
                self.transitions[p] = {}
                info = _Info(False, frozenset({p}), frozenset({p}))
                return self._log("symbol", node, info, [p], [],
                                 f"Symbol '{value}': create state {q(p)}. First = Last = {{{q(p)}}}.")
            case Union(left, right):
                l, r = self.build(left), self.build(right)
                info = _Info(l.nullable or r.nullable, l.first | r.first, l.last | r.last)
                return self._log("union", node, info, [], [],
                                 f"Union: First = {names(l.first)} ∪ {names(r.first)} = {names(info.first)}; "
                                 f"Last = {names(l.last)} ∪ {names(r.last)} = {names(info.last)}.")
            case Concat(left, right):
                l, r = self.build(left), self.build(right)
                edges = self._link(l.last, r.first)
                info = _Info(l.nullable and r.nullable,
                             l.first | (r.first if l.nullable else frozenset()),
                             r.last | (l.last if r.nullable else frozenset()))
                return self._log("concat", node, info, [], edges,
                                 f"Concatenation: every state in Last(left) = {names(l.last)} gets the transitions "
                                 f"of First(right) = {names(r.first)}. First = {names(info.first)}, "
                                 f"Last = {names(info.last)}.")
            case Star(child):
                c = self.build(child)
                edges = self._link(c.last, c.first)
                info = _Info(True, c.first, c.last)
                return self._log("star", node, info, [], edges,
                                 f"Kleene star: every state in Last = {names(c.last)} gets the transitions of "
                                 f"First = {names(c.first)}, so the part can repeat. "
                                 f"The expression can also match nothing, so it is nullable.")
        raise TypeError(f"Unknown AST node: {node!r}")


def build_nfa(ast: Node) -> ConstructionResult:
    """Build the NFA for a parsed expression."""
    builder = _Builder()
    root = builder.build(ast)
    q = NFA.name
    edges = builder._link(frozenset({0}), root.first)
    accepting = set(root.last) | ({0} if root.nullable else set())
    builder.steps.append(ConstructionStep(
        index=len(builder.steps) + 1, rule="start", expression=to_regex(ast),
        first=[q(x) for x in sorted(root.first)], last=[q(x) for x in sorted(root.last)], nullable=root.nullable,
        new_states=[0], transitions=edges,
        description=(f"Start state {q(0)}: it gets the transitions of First = "
                     f"{{{', '.join(q(x) for x in sorted(root.first))}}}. Accepting states = Last"
                     f"{' plus ' + q(0) + ' (the expression matches the empty string)' if root.nullable else ''}"
                     f" = {{{', '.join(q(x) for x in sorted(accepting))}}}.")))
    nfa = NFA(
        states=sorted(builder.transitions),
        alphabet=sorted(alphabet_of(ast)),
        transitions=builder.transitions,
        start=0,
        accepting=accepting,
    )
    return ConstructionResult(nfa=nfa, steps=builder.steps)
