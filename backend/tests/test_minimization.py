import itertools

import pytest

from app.algorithms.automata import DFA
from app.algorithms.equivalence import are_equivalent, find_difference
from app.algorithms.minimization import complete_dfa, minimize_dfa, remove_unreachable
from app.algorithms.simulator import simulate_dfa
from app.services.pipeline import run_pipeline


def textbook_dfa() -> DFA:
    """6-state DFA over {0,1} (classic example): minimal form has 3 states."""
    t = {
        "A": {"0": "B", "1": "C"}, "B": {"0": "A", "1": "D"}, "C": {"0": "E", "1": "F"},
        "D": {"0": "E", "1": "F"}, "E": {"0": "E", "1": "F"}, "F": {"0": "F", "1": "F"},
    }
    return DFA(list(t), ["0", "1"], t, "A", {"C", "D", "E"})


def test_textbook_example_merges_equivalent_states():
    dfa = textbook_dfa()
    result = minimize_dfa(dfa)
    assert are_equivalent(dfa, result.minimized)
    merged = sorted(sorted(g.members) for g in result.groups if len(g.members) > 1)
    assert ["C", "D", "E"] == merged[0] or ["C", "D", "E"] in merged


def test_unreachable_states_removed():
    t = {"S": {"a": "S"}, "X": {"a": "S"}}
    dfa = DFA(["S", "X"], ["a"], t, "S", {"S"})
    kept, removed = remove_unreachable(dfa)
    assert removed == ["X"] and kept.states == ["S"]
    assert len(minimize_dfa(dfa).minimized.states) == 1


def test_partial_dfa_gets_dead_state():
    dfa = DFA(["S", "F"], ["a", "b"], {"S": {"a": "F"}, "F": {}}, "S", {"F"})
    completed, added = complete_dfa(dfa)
    assert added and completed.is_complete() and "φ" in completed.states


def test_final_and_nonfinal_always_separate():
    result = minimize_dfa(textbook_dfa())
    for group in result.groups:
        assert len({m in result.original.accepting for m in group.members}) == 1


def test_distinguishing_strings_really_distinguish():
    result = minimize_dfa(textbook_dfa())
    dfa = result.original
    for rnd in result.rounds:
        for pair in rnd.marked:
            word = "" if pair.distinguisher == "ε" else pair.distinguisher

            def run(start):
                state = start
                for ch in word:
                    state = dfa.step(state, ch)
                return state in dfa.accepting

            assert run(pair.first) != run(pair.second), pair


@pytest.mark.parametrize("expr", ["(a+b)*abb", "a*", "ab+ba", "(a+b)*", "a(b+c)*d", "(ab)*+(ba)*", "b*(ab*ab*)*"])
def test_minimized_equivalent_for_many_expressions(expr):
    r = run_pipeline(expr)
    assert r.counterexample is None
    assert len(r.minimization.minimized.states) <= len(r.subset.dfa.states)
    alphabet = r.construction.nfa.alphabet
    for n in range(7):
        for letters in itertools.product(alphabet, repeat=n):
            w = "".join(letters)
            assert simulate_dfa(r.subset.dfa, w).accepted == simulate_dfa(r.minimization.minimized, w).accepted


def test_methods_agree_for_many_expressions():
    for expr in ["(a+b)*abb", "a*", "ab+ba", "a(b+c)*d", "b*(ab*ab*)*"]:
        assert run_pipeline(expr).minimization.methods_agree, expr


def test_slide_example_partition_method():
    """Week-5 slide example: states A..E, final E.  Expected: {A,C} merge, B, D, E stay separate."""
    t = {"A": {"0": "B", "1": "C"}, "B": {"0": "B", "1": "D"}, "C": {"0": "B", "1": "C"},
         "D": {"0": "B", "1": "E"}, "E": {"0": "B", "1": "C"}}
    result = minimize_dfa(DFA(list(t), ["0", "1"], t, "A", {"E"}))
    assert [s.blocks for s in result.partition_steps][0] == [["A", "B", "C", "D"], ["E"]]
    assert sorted(result.minimized.states) == ["AC", "B", "D", "E"]


def test_classic_abb_minimal_size():
    # (a+b)*abb has the well-known 4-state minimal DFA (no dead state needed)
    r = run_pipeline("(a+b)*abb")
    assert len(r.minimization.minimized.states) == 4


def test_find_difference_detects_different_languages():
    a = run_pipeline("a+b").subset.dfa
    b = run_pipeline("a").subset.dfa
    assert find_difference(a, b) == "b"
