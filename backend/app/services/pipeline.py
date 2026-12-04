"""Orchestrates the whole RE -> NFA -> DFA -> minimized DFA pipeline."""
from __future__ import annotations

from dataclasses import dataclass

from app.algorithms import ast as ast_module
from app.algorithms.equivalence import find_difference
from app.algorithms.lexer import Token, tokenize
from app.algorithms.minimization import MinimizationResult, minimize_dfa
from app.algorithms.parser import Parser
from app.algorithms.subset_construction import SubsetResult, convert_nfa_to_dfa
from app.algorithms.nfa_construction import ConstructionResult, build_nfa
from app.core.config import MAX_EXPRESSION_LENGTH, MAX_TEST_STRING_LENGTH
from app.core.errors import AutomataError, RegexSyntaxError, UnsupportedExpressionError


@dataclass
class PipelineResult:
    expression: str
    tokens: list[Token]
    ast: ast_module.Node
    construction: ConstructionResult
    subset: SubsetResult
    minimization: MinimizationResult
    counterexample: str | None  # None => original and minimized DFA are equivalent


def run_pipeline(expression: str) -> PipelineResult:
    """Parse the expression and run all three algorithms (raises AutomataError subclasses)."""
    if len(expression) > MAX_EXPRESSION_LENGTH:
        raise RegexSyntaxError(f"The expression is too long (limit: {MAX_EXPRESSION_LENGTH} characters).")
    tokens = tokenize(expression)
    tree = Parser(tokens).parse()
    construction = build_nfa(tree)
    subset = convert_nfa_to_dfa(construction.nfa)
    minimization = minimize_dfa(subset.dfa)
    counterexample = find_difference(subset.dfa, minimization.minimized)
    return PipelineResult(expression, tokens, tree, construction, subset, minimization, counterexample)


def validate_test_strings(strings: list[str]) -> None:
    for text in strings:
        if len(text) > MAX_TEST_STRING_LENGTH:
            raise AutomataError(f"Test strings may be at most {MAX_TEST_STRING_LENGTH} characters long.")


from functools import lru_cache  # noqa: E402

from app.core.config import ASSIGNED_EXPRESSION  # noqa: E402


@lru_cache(maxsize=1)
def assigned_pipeline() -> PipelineResult:
    """The website is locked to the assigned expression, so the result is computed once and cached."""
    return run_pipeline(ASSIGNED_EXPRESSION)


def check_expression(text: str) -> str:
    """Accept only the project's expression.

    1. Syntax errors are reported first (with positions), so typos get a helpful message.
    2. A valid but different expression is refused with an explanatory message.
    Spacing does not matter: the two expressions are compared as syntax trees.
    """
    if len(text) > MAX_EXPRESSION_LENGTH:
        raise RegexSyntaxError(f"The expression is too long (limit: {MAX_EXPRESSION_LENGTH} characters).")
    entered = Parser(tokenize(text)).parse()
    expected = assigned_pipeline().ast
    if entered != expected:
        raise UnsupportedExpressionError(
            f"This website works only on the expression given for the project: {ASSIGNED_EXPRESSION}. "
            "Please enter that expression."
        )
    return ASSIGNED_EXPRESSION
