"""Tests for Project 56:  dfg + d(f + ff + fff)*g + gd

Language (derived by hand):  { d f^n g : n >= 0 }  U  { gd }
   - d(f + ff + fff)* g generates d f^n g for every n >= 0 (any n is a sum of 1s, 2s and 3s),
     which already contains dfg (n = 1) and dg (n = 0).
Minimal DFA (dead state eliminated, as in the course method) has 4 states: start, "after d f*", "after g", accept.
"""
import itertools
import re

import pytest

from app.algorithms.equivalence import are_equivalent, find_difference
from app.algorithms.simulator import nfa_accepts, simulate_dfa
from app.services.pipeline import run_pipeline

ACCEPTED = ["dfg", "dg", "dffg", "dfffg", "dffffg", "dfffffg", "gd"]
REJECTED = ["df", "fg", "dd", "dgg", "", "g", "d", "gdd", "dgd", "gdg", "f", "x"]


@pytest.mark.parametrize("text", ACCEPTED)
def test_accepted_strings(assigned, text):
    assert nfa_accepts(assigned.construction.nfa, text)
    assert simulate_dfa(assigned.subset.dfa, text).accepted
    assert simulate_dfa(assigned.minimization.minimized, text).accepted


@pytest.mark.parametrize("text", REJECTED)
def test_rejected_strings(assigned, text):
    assert not nfa_accepts(assigned.construction.nfa, text)
    assert not simulate_dfa(assigned.subset.dfa, text).accepted
    assert not simulate_dfa(assigned.minimization.minimized, text).accepted


def test_alphabet(assigned):
    assert assigned.construction.nfa.alphabet == ["d", "f", "g"]


def test_dfa_is_complete_with_dead_state(assigned):
    dfa = assigned.subset.dfa
    assert dfa.is_complete()
    assert "φ" in dfa.states and dfa.states[-1] == "φ"
    assert dfa.dead_states() == {"φ"}


def test_dfa_start_is_the_nfa_start_state(assigned):
    nfa = assigned.construction.nfa
    assert assigned.subset.subsets[assigned.subset.dfa.start] == frozenset({nfa.start})


def test_dfa_accepting_states_contain_an_nfa_accepting_state(assigned):
    for name, subset in assigned.subset.subsets.items():
        assert (name in assigned.subset.dfa.accepting) == bool(subset & assigned.construction.nfa.accepting)


def test_minimized_has_four_states_and_merges_expected_groups(assigned):
    mini = assigned.minimization
    assert len(mini.minimized.states) == 4
    assert mini.removed_dead == ["φ"] and mini.removed_unreachable == []
    assert sorted(mini.minimized.states) == ["A", "BDGI", "C", "EFH"]
    merged = sorted(sorted(g.members) for g in mini.groups if len(g.members) > 1)
    assert merged == [["B", "D", "G", "I"], ["E", "F", "H"]]
    assert mini.minimized.accepting == {"EFH"}


def test_partition_steps_follow_the_slides(assigned):
    steps = assigned.minimization.partition_steps
    assert steps[0].blocks == [["A", "B", "C", "D", "G", "I"], ["E", "F", "H"]]  # P0: non-final, final
    assert steps[-1].stable and steps[-1].blocks == steps[-2].blocks            # Pk = Pk-1
    assert [len(s.blocks) for s in steps[:-1]] == sorted(len(s.blocks) for s in steps[:-1])  # only ever refines


def test_table_filling_agrees_with_partition_method(assigned):
    assert assigned.minimization.methods_agree


def test_minimized_is_minimal_no_equivalent_states_remain(assigned):
    from app.algorithms.minimization import minimize_dfa
    again = minimize_dfa(assigned.minimization.minimized)
    assert len(again.minimized.states) == len(assigned.minimization.minimized.states)


def test_original_and_minimized_are_equivalent(assigned):
    assert assigned.counterexample is None
    assert are_equivalent(assigned.subset.dfa, assigned.minimization.minimized)


def test_exhaustive_agreement_with_python_re_oracle(assigned):
    """Compare NFA, DFA and minimized DFA with Python's re module on all strings up to length 7.

    ``re`` is used ONLY inside this test as an independent oracle; the application never calls it.
    """
    oracle = re.compile(r"dfg|d(f|ff|fff)*g|gd")
    for length in range(8):
        for letters in itertools.product("dfg", repeat=length):
            word = "".join(letters)
            expected = oracle.fullmatch(word) is not None
            assert nfa_accepts(assigned.construction.nfa, word) == expected, word
            assert simulate_dfa(assigned.subset.dfa, word).accepted == expected, word
            assert simulate_dfa(assigned.minimization.minimized, word).accepted == expected, word


def test_trace_steps_for_dfg(assigned):
    trace = simulate_dfa(assigned.minimization.minimized, "dfg")
    assert [(s.symbol) for s in trace.steps] == ["d", "f", "g"]
    assert trace.accepted and trace.final_state in assigned.minimization.minimized.accepting
