"""Abstract Syntax Tree (AST) for regular expressions.

Four node kinds are enough for the supported grammar:
    Symbol  - a single alphabet character
    Union   - L | R      (written  L + R  in this project)
    Concat  - L R
    Star    - C*
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Union as TUnion

# Binding strength used when converting the tree back to text.
_PREC_UNION, _PREC_CONCAT, _PREC_STAR, _PREC_ATOM = 1, 2, 3, 4


@dataclass(frozen=True)
class Symbol:
    value: str


@dataclass(frozen=True)
class Union:
    left: "Node"
    right: "Node"


@dataclass(frozen=True)
class Concat:
    left: "Node"
    right: "Node"


@dataclass(frozen=True)
class Star:
    child: "Node"


Node = TUnion[Symbol, Union, Concat, Star]


def _precedence(node: Node) -> int:
    if isinstance(node, Symbol):
        return _PREC_ATOM
    if isinstance(node, Star):
        return _PREC_STAR
    if isinstance(node, Concat):
        return _PREC_CONCAT
    return _PREC_UNION


def to_regex(node: Node) -> str:
    """Render the tree as a normalised regular expression (minimal parentheses)."""

    def wrap(child: Node, minimum: int) -> str:
        text = to_regex(child)
        return f"({text})" if _precedence(child) < minimum else text

    if isinstance(node, Symbol):
        return node.value
    if isinstance(node, Union):
        return f"{wrap(node.left, _PREC_UNION)} + {wrap(node.right, _PREC_UNION + 1)}"
    if isinstance(node, Concat):
        return f"{wrap(node.left, _PREC_CONCAT)}{wrap(node.right, _PREC_CONCAT + 1)}"
    # Star: the operand must be a single atom, otherwise it needs parentheses.
    return f"{wrap(node.child, _PREC_ATOM)}*"


def alphabet_of(node: Node) -> set[str]:
    """Collect every symbol used in the expression."""
    if isinstance(node, Symbol):
        return {node.value}
    if isinstance(node, Star):
        return alphabet_of(node.child)
    return alphabet_of(node.left) | alphabet_of(node.right)


def to_dict(node: Node) -> dict[str, Any]:
    """JSON-friendly tree used by the frontend to draw the parse tree."""
    if isinstance(node, Symbol):
        return {"type": "symbol", "label": node.value, "children": []}
    if isinstance(node, Star):
        return {"type": "star", "label": "*", "children": [to_dict(node.child)]}
    kind = "union" if isinstance(node, Union) else "concat"
    label = "+" if kind == "union" else "·"
    return {"type": kind, "label": label, "children": [to_dict(node.left), to_dict(node.right)]}
