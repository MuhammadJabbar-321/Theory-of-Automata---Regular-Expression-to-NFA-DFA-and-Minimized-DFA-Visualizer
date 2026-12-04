from app.algorithms.nfa_construction import build_nfa
from app.algorithms.parser import parse
from app.algorithms.simulator import nfa_accepts


def _edge_count(nfa):
    return sum(len(t) for row in nfa.transitions.values() for t in row.values())


def test_single_symbol_has_two_states():
    nfa = build_nfa(parse("a")).nfa
    assert len(nfa.states) == 2
    assert nfa.targets(nfa.start, "a") == {1} and nfa.accepting == {1}


def test_one_state_per_symbol_plus_start():
    assert len(build_nfa(parse("a+b")).nfa.states) == 3
    assert len(build_nfa(parse("ab")).nfa.states) == 3
    assert len(build_nfa(parse("dfg + d(f + ff + fff)*g + gd")).nfa.states) == 14


def test_union_has_two_accepting_states():
    nfa = build_nfa(parse("a+b")).nfa
    assert nfa.accepting == {1, 2}


def test_star_makes_start_accepting_and_loops():
    nfa = build_nfa(parse("a*")).nfa
    assert nfa.start in nfa.accepting          # matches the empty string
    assert nfa.targets(1, "a") == {1}          # repeats


def test_every_transition_reads_a_real_symbol():
    nfa = build_nfa(parse("dfg + d(f + ff + fff)*g + gd")).nfa
    for row in nfa.transitions.values():
        assert set(row) <= set(nfa.alphabet)


def test_nothing_loops_back_into_start():
    nfa = build_nfa(parse("dfg + d(f + ff + fff)*g + gd")).nfa
    assert [s for s in nfa.states for row in nfa.transitions[s].values() if nfa.start in row] == []


def test_steps_recorded_for_every_ast_node():
    result = build_nfa(parse("(a+b)*c"))
    rules = [s.rule for s in result.steps]
    assert rules.count("symbol") == 3 and rules.count("union") == 1
    assert rules.count("star") == 1 and rules.count("concat") == 1 and rules[-1] == "start"


def test_nfa_acceptance_simple():
    nfa = build_nfa(parse("(a+b)*abb")).nfa
    assert nfa_accepts(nfa, "aabb") and nfa_accepts(nfa, "abb")
    assert not nfa_accepts(nfa, "ab") and not nfa_accepts(nfa, "abba")
    assert nfa_accepts(build_nfa(parse("a*")).nfa, "")
