"""Custom exceptions used by the algorithms and the API layer."""
from __future__ import annotations


class AutomataError(Exception):
    """Base class for every expected (user-facing) error."""


class RegexSyntaxError(AutomataError):
    """Raised when the regular expression is not valid.

    Attributes:
        message: Human friendly description of the problem.
        position: 1-based character position in the ORIGINAL input (or None).
        length: How many characters the problem spans (used for highlighting).
    """

    def __init__(self, message: str, position: int | None = None, length: int = 1):
        super().__init__(message)
        self.message = message
        self.position = position
        self.length = length


class StateLimitError(AutomataError):
    """Raised when subset construction would create too many DFA states."""


class UnsupportedExpressionError(AutomataError):
    """Raised when a valid expression is entered that is not the project's expression."""
