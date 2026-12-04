"""Tokenizer for regular expressions.

Grammar of the supported language (EBNF):

    expression ::= term ( '+' term )*          union          (lowest precedence)
    term       ::= factor+                     implicit concatenation
    factor     ::= atom '*'?                   Kleene star    (highest precedence)
    atom       ::= SYMBOL | '(' expression ')'
    SYMBOL     ::= [A-Za-z0-9]                 ONE character = ONE symbol

Whitespace is ignored.  Every other character is rejected explicitly.
"""
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum

from app.core.errors import RegexSyntaxError


class TokenKind(str, Enum):
    SYMBOL = "SYMBOL"
    UNION = "UNION"
    STAR = "STAR"
    LPAREN = "LPAREN"
    RPAREN = "RPAREN"


@dataclass(frozen=True)
class Token:
    kind: TokenKind
    value: str
    position: int  # 1-based position in the original text


_SPECIAL = {
    "+": TokenKind.UNION,
    "*": TokenKind.STAR,
    "(": TokenKind.LPAREN,
    ")": TokenKind.RPAREN,
}

_HINTS = {
    "|": "Use '+' for union.",
    "?": "The optional operator '?' is not supported; write (r + ...) instead.",
    ".": "Concatenation is implicit; just write symbols next to each other.",
    "ε": "Epsilon is not a symbol in the input syntax.",
    "^": "Anchors are not supported.",
    "$": "Anchors are not supported.",
}


def tokenize(text: str) -> list[Token]:
    """Convert raw text into tokens, raising RegexSyntaxError on bad characters."""
    tokens: list[Token] = []
    for index, char in enumerate(text, start=1):
        if char.isspace():
            continue
        if char in _SPECIAL:
            tokens.append(Token(_SPECIAL[char], char, index))
        elif char.isascii() and char.isalnum():
            tokens.append(Token(TokenKind.SYMBOL, char, index))
        else:
            hint = _HINTS.get(char, "Allowed characters: letters, digits, '+', '*', '(' and ')'.")
            raise RegexSyntaxError(f"Unsupported character '{char}' at position {index}. {hint}", index)
    if not tokens:
        raise RegexSyntaxError("The expression is empty. Enter a regular expression such as (a + b)*abb.")
    return tokens
