import pytest

from app.algorithms.ast import Concat, Star, Symbol, Union, to_regex
from app.algorithms.parser import parse
from app.core.errors import RegexSyntaxError


def test_precedence_union_lowest():
    tree = parse("ab+c")
    assert tree == Union(Concat(Symbol("a"), Symbol("b")), Symbol("c"))


def test_star_binds_tighter_than_concat():
    assert parse("ab*") == Concat(Symbol("a"), Star(Symbol("b")))


def test_parentheses_override_precedence():
    assert parse("(a+b)c") == Concat(Union(Symbol("a"), Symbol("b")), Symbol("c"))


def test_whitespace_ignored_and_roundtrip():
    tree = parse("dfg + d(f + ff + fff)*g + gd")
    assert to_regex(tree) == "dfg + d(f + ff + fff)*g + gd"
    assert parse(to_regex(tree)) == tree


@pytest.mark.parametrize("text,fragment", [
    ("(a+b", "Missing closing parenthesis"),
    ("a+b)", "Unmatched closing parenthesis"),
    ("a++b", "consecutive union"),
    ("+a", "Missing operand before union"),
    ("a+", "Missing operand after union"),
    ("*a", "nothing to repeat"),
    ("a**", "repeated '*'"),
    ("()", "Empty parentheses"),
    ("", "empty"),
    ("   ", "empty"),
    ("a|b", "Unsupported character '|'"),
    ("a?b", "Unsupported character '?'"),
    ("a-b", "Unsupported character"),
    ("(+a)", "Missing operand before union"),
    ("(a+)", "Missing operand after union"),
    (")", "Unmatched closing parenthesis"),
])
def test_invalid_expressions(text, fragment):
    with pytest.raises(RegexSyntaxError) as info:
        parse(text)
    assert fragment.lower() in info.value.message.lower()


def test_error_positions_are_one_based():
    with pytest.raises(RegexSyntaxError) as info:
        parse("(a+b")
    assert info.value.position == 1
    with pytest.raises(RegexSyntaxError) as info:
        parse("a++b")
    assert info.value.position == 2
