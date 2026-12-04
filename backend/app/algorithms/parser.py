"""Recursive-descent parser: tokens -> AST.

Precedence (highest first): Kleene star, concatenation, union.
Each grammar rule from lexer.py is one method below, so the code mirrors the grammar.
"""
from __future__ import annotations

from app.algorithms.ast import Concat, Node, Star, Symbol, Union
from app.algorithms.lexer import Token, TokenKind, tokenize
from app.core.errors import RegexSyntaxError


class Parser:
    def __init__(self, tokens: list[Token]):
        self._tokens = tokens
        self._pos = 0
        self._depth = 0  # current parenthesis nesting

    # ----- helpers --------------------------------------------------------
    def _peek(self) -> Token | None:
        return self._tokens[self._pos] if self._pos < len(self._tokens) else None

    def _advance(self) -> Token:
        token = self._tokens[self._pos]
        self._pos += 1
        return token

    # ----- grammar rules --------------------------------------------------
    def parse(self) -> Node:
        node = self._expression()
        leftover = self._peek()
        if leftover is not None:  # only ')' can remain here
            raise RegexSyntaxError(
                f"Unmatched closing parenthesis at position {leftover.position}.", leftover.position
            )
        return node

    def _expression(self) -> Node:
        """expression ::= term ('+' term)*"""
        node = self._term()
        while (token := self._peek()) is not None and token.kind is TokenKind.UNION:
            plus = self._advance()
            nxt = self._peek()
            if nxt is not None and nxt.kind is TokenKind.UNION:
                raise RegexSyntaxError(
                    f"Invalid consecutive union operators '+' at positions {plus.position} and "
                    f"{nxt.position}. Each '+' needs an operand on both sides.",
                    plus.position,
                    nxt.position - plus.position + 1,
                )
            if nxt is None or nxt.kind is TokenKind.RPAREN:
                raise RegexSyntaxError(
                    f"Missing operand after union operator '+' at position {plus.position}.",
                    plus.position,
                )
            node = Union(node, self._term())
        return node

    def _term(self) -> Node:
        """term ::= factor+   (implicit concatenation)"""
        first = self._peek()
        if first is None or first.kind not in (TokenKind.SYMBOL, TokenKind.LPAREN):
            self._raise_missing_operand(first)
        node = self._factor()
        while (token := self._peek()) is not None and token.kind in (TokenKind.SYMBOL, TokenKind.LPAREN):
            node = Concat(node, self._factor())
        return node

    def _factor(self) -> Node:
        """factor ::= atom '*'?"""
        node = self._atom()
        star = self._peek()
        if star is not None and star.kind is TokenKind.STAR:
            self._advance()
            node = Star(node)
            again = self._peek()
            if again is not None and again.kind is TokenKind.STAR:
                raise RegexSyntaxError(
                    f"Invalid repetition: repeated '*' at positions {star.position} and "
                    f"{again.position}. Use a single '*' (a** means the same as a*).",
                    star.position,
                    again.position - star.position + 1,
                )
        return node

    def _atom(self) -> Node:
        """atom ::= SYMBOL | '(' expression ')'"""
        token = self._advance()
        if token.kind is TokenKind.SYMBOL:
            return Symbol(token.value)
        # token is '('
        self._depth += 1
        inner = self._peek()
        if inner is None:
            raise RegexSyntaxError(
                f"Missing closing parenthesis for '(' at position {token.position}.", token.position
            )
        if inner.kind is TokenKind.RPAREN:
            raise RegexSyntaxError(
                f"Empty parentheses at positions {token.position}-{inner.position}. "
                "Put an expression inside '( )'.",
                token.position,
                inner.position - token.position + 1,
            )
        node = self._expression()
        closing = self._peek()
        if closing is None:
            raise RegexSyntaxError(
                f"Missing closing parenthesis for '(' at position {token.position}.", token.position
            )
        self._advance()  # consume ')'
        self._depth -= 1
        return node

    def _raise_missing_operand(self, token: Token | None) -> None:
        if token is None:
            raise RegexSyntaxError("Unexpected end of expression: an operand is missing.")
        if token.kind is TokenKind.UNION:
            raise RegexSyntaxError(
                f"Missing operand before union operator '+' at position {token.position}.", token.position
            )
        if token.kind is TokenKind.STAR:
            raise RegexSyntaxError(
                f"Invalid repetition: '*' at position {token.position} has nothing to repeat.", token.position
            )
        if self._depth == 0:
            raise RegexSyntaxError(
                f"Unmatched closing parenthesis at position {token.position}.", token.position
            )
        raise RegexSyntaxError(f"Missing operand before ')' at position {token.position}.", token.position)


def parse(text: str) -> Node:
    """Parse regular-expression text into an AST (raises RegexSyntaxError)."""
    return Parser(tokenize(text)).parse()
