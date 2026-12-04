# Algorithms (student-friendly)

## 1. Parsing
Text → tokens (`lexer.py`) → AST (`parser.py`). One parser method per grammar rule:
`expression ::= term ('+' term)*`, `term ::= factor+`, `factor ::= atom '*'?`, `atom ::= SYMBOL | '(' expression ')'`.
Lower rules bind tighter, so star > concatenation > union.

## 2. Thompson's construction (`thompson.py`)
Walk the AST bottom-up; each node returns a fragment (start, accept).
- Symbol `a`: two new states joined by `a`.
- Union: new start/accept; ε to both operands, ε from both operand accepts.
- Concatenation: ε from left accept to right start (no new states).
- Star: new start/accept; ε skip, enter, repeat, leave.
Every created state/transition is logged as a step shown in the UI.

## 3. Subset construction (`subset_construction.py`)
```
start  = ε-closure({nfa.start})
queue  = [start]
while queue:  S = pop
    for a in alphabet:  T = ε-closure(move(S, a));  record δ(S,a)=T; enqueue if new
final  = every subset containing nfa.accept ;  φ = dead state
```
`epsilon_closure` = depth-first search over ε-edges. `move` = union of `δ(q, a)` for q in S.

## 4. Minimization (`minimization.py`) — as taught in Week 5
**Method 1, partitioning (builds the result):**
1. Remove inaccessible states and dead states.
2. Transition table of what is left.
3. P0 = {non-final}, {final}.
4. Pk: split blocks whose states reach different blocks of P(k-1) on some symbol.
5. Stop when Pk = P(k-1).
6. Merge each block into one state (A and C → "AC").

**Method 2, table filling (cross-check):** mark (final, non-final) pairs; then mark (p, q) when a symbol leads to a marked pair; unmarked pairs are equivalent. The program checks both methods give the same equivalent states.

## 5. Simulation (`simulator.py`)
DFA: follow one transition per symbol, record each step. NFA: track the set of current states with ε-closure.
