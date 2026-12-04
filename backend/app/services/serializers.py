"""Convert algorithm results into JSON-friendly dictionaries for the API and the PDF report."""
from __future__ import annotations

from typing import Any

from app.algorithms.automata import DFA, NFA
from app.algorithms.minimization import MinimizationResult
from app.algorithms.simulator import DfaTrace, nfa_accepts, simulate_dfa
from app.services.pipeline import PipelineResult


def _edges(pairs: dict[tuple[str, str], list[str]]) -> list[dict[str, Any]]:
    """Merge parallel transitions (same source/target) into one edge with a combined label."""
    edges = []
    for (src, dst), symbols in pairs.items():
        ordered = sorted(set(symbols))
        edges.append({"id": f"{src}->{dst}", "source": src, "target": dst,
                      "symbols": ordered, "label": ", ".join(ordered)})
    return edges


def nfa_view(nfa: NFA) -> dict[str, Any]:
    states = [{
        "id": NFA.name(s), "label": NFA.name(s),
        "is_start": s == nfa.start, "is_final": s in nfa.accepting, "is_dead": False, "members": [],
    } for s in nfa.states]
    grouped: dict[tuple[str, str], list[str]] = {}
    rows = []
    columns = list(nfa.alphabet)
    for s in nfa.states:
        cells = {}
        for symbol in columns:
            targets = nfa.names(nfa.targets(s, symbol))
            cells[symbol] = targets
            for t in targets:
                grouped.setdefault((NFA.name(s), t), []).append(symbol)
        rows.append({"state": NFA.name(s), "is_start": s == nfa.start, "is_final": s in nfa.accepting, "cells": cells})
    return {
        "kind": "nfa", "states": states, "alphabet": list(nfa.alphabet), "start": NFA.name(nfa.start),
        "accepting": nfa.names(nfa.accepting), "edges": _edges(grouped),
        "table": {"columns": columns, "rows": rows},
    }


def dfa_view(dfa: DFA, kind: str) -> dict[str, Any]:
    dead = dfa.dead_states()
    states, rows = [], []
    grouped: dict[tuple[str, str], list[str]] = {}
    for s in dfa.states:
        members = dfa.members.get(s, [])
        states.append({
            "id": s, "label": s, "is_start": s == dfa.start, "is_final": s in dfa.accepting,
            "is_dead": s in dead, "members": members,
        })
        cells = {}
        for symbol in dfa.alphabet:
            target = dfa.step(s, symbol)
            cells[symbol] = [target] if target is not None else []
            if target is not None:
                grouped.setdefault((s, target), []).append(symbol)
        rows.append({"state": s, "is_start": s == dfa.start, "is_final": s in dfa.accepting, "cells": cells})
    return {
        "kind": kind, "states": states, "alphabet": list(dfa.alphabet), "start": dfa.start,
        "accepting": sorted(dfa.accepting), "edges": _edges(grouped),
        "table": {"columns": list(dfa.alphabet), "rows": rows},
    }


def _minimization_view(result: MinimizationResult) -> dict[str, Any]:
    pairs = []
    for rnd in result.rounds:
        for m in rnd.marked:
            pairs.append({"first": m.first, "second": m.second, "distinguishable": True, "round": m.round,
                          "distinguisher": m.distinguisher, "reason": m.reason})
    for a, b in result.equivalent_pairs:
        pairs.append({"first": a, "second": b, "distinguishable": False, "round": None, "distinguisher": None,
                      "reason": "Never distinguished, so equivalent."})
    return {
        "original": dfa_view(result.original, "dfa"),
        "live": dfa_view(result.live, "dfa"),
        "minimized": dfa_view(result.minimized, "min_dfa"),
        "removed_unreachable": result.removed_unreachable,
        "removed_dead": result.removed_dead,
        "added_dead_state": result.added_dead_state,
        "partition_steps": [{"k": p.k, "blocks": p.blocks, "signatures": p.signatures, "stable": p.stable,
                             "note": p.note} for p in result.partition_steps],
        "rounds": [{"index": r.index, "description": r.description, "marked": [
            {"first": m.first, "second": m.second, "symbol": m.symbol,
             "distinguisher": m.distinguisher, "reason": m.reason} for m in r.marked]} for r in result.rounds],
        "pairs": pairs,
        "groups": [{"name": g.name, "members": g.members, "merged": len(g.members) > 1} for g in result.groups],
        "state_map": result.state_map,
        "methods_agree": result.methods_agree,
    }


def result_to_dict(result: PipelineResult) -> dict[str, Any]:
    nfa, dfa, mini = result.construction.nfa, result.subset.dfa, result.minimization
    nfa_dict = nfa_view(nfa)
    nfa_dict["steps"] = [{
        "index": s.index, "rule": s.rule, "expression": s.expression, "first": s.first, "last": s.last,
        "nullable": s.nullable, "new_states": [NFA.name(x) for x in s.new_states],
        "transitions": [{"source": NFA.name(a), "symbol": sym, "target": NFA.name(b)} for a, sym, b in s.transitions],
        "description": s.description,
    } for s in result.construction.steps]
    dfa_dict = dfa_view(dfa, "dfa")
    dfa_dict["steps"] = [{
        "kind": s.kind, "source": s.source, "symbol": s.symbol, "move": s.move_set,
        "target": s.target, "is_new": s.is_new, "description": s.description,
    } for s in result.subset.steps]
    from app.algorithms import ast as ast_module  # local import keeps the top of the file short
    return {
        "expression": result.expression,
        "normalized": ast_module.to_regex(result.ast),
        "alphabet": list(nfa.alphabet),
        "tokens": [{"kind": t.kind.value, "value": t.value, "position": t.position} for t in result.tokens],
        "ast": ast_module.to_dict(result.ast),
        "nfa": nfa_dict,
        "dfa": dfa_dict,
        "minimization": _minimization_view(mini),
        "equivalence": {"equivalent": result.counterexample is None, "counterexample": result.counterexample},
        "summary": {
            "nfa_states": len(nfa.states),
            "nfa_transitions": sum(len(t) for row in nfa.transitions.values() for t in row.values()),
            "dfa_states": len(dfa.states),
            "min_dfa_states": len(mini.minimized.states),
            "alphabet_size": len(nfa.alphabet),
            "states_saved": len(dfa.states) - len(mini.minimized.states),
        },
    }


def trace_to_dict(trace: DfaTrace) -> dict[str, Any]:
    return {
        "input": trace.input, "accepted": trace.accepted, "final_state": trace.final_state,
        "message": trace.message,
        "steps": [{"index": s.index, "source": s.source, "symbol": s.symbol, "target": s.target} for s in trace.steps],
    }


def simulate_strings(result: PipelineResult, strings: list[str]) -> list[dict[str, Any]]:
    """Run each string on the NFA, the DFA and the minimized DFA, and compare the verdicts."""
    out = []
    for text in strings:
        text = "".join(text.split())  # spaces are not part of the alphabet; ignore them
        if text == "ε":  # allow typing ε for the empty string
            text = ""
        dfa_trace = simulate_dfa(result.subset.dfa, text)
        min_trace = simulate_dfa(result.minimization.minimized, text)
        nfa_ok = nfa_accepts(result.construction.nfa, text)
        out.append({
            "input": text,
            "nfa_accepted": nfa_ok,
            "dfa": trace_to_dict(dfa_trace),
            "min_dfa": trace_to_dict(min_trace),
            "consistent": nfa_ok == dfa_trace.accepted == min_trace.accepted,
        })
    return out
