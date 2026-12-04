# Project documentation — Automata Studio (TOA)

**Student:** Muhammad Jabbar · **University:** Riphah International University · **Expression:** `dfg + d(f + ff + fff)*g + gd`

## Architecture
React/TypeScript SPA ⇄ JSON over HTTP ⇄ FastAPI. Layers on the backend:
`algorithms/` (pure functions and data classes, no web code) → `services/` (pipeline orchestration, JSON serialization, PDF) → `api/` (validation + routing). The frontend never re-implements automata logic; it renders what the API returns. dagre is used only for diagram *layout*.

## API
| Method & path | Purpose |
|---|---|
| GET `/api/health` | liveness |
| GET `/api/project` | project info, assigned expression, examples |
| POST `/api/check` `{expression}` | search bar: accepts only the project expression |
| GET `/api/automata` | full pipeline result for the fixed expression: steps, tables, diagram data |
| POST `/api/simulate` `{strings[]}` | NFA/DFA/minimal-DFA verdicts and traces |
| POST `/api/report` `{strings[]}` | PDF report |
Errors use one shape: `{"error": {"type", "message", "position", "length"}}` (HTTP 400/422/500).

## Connection between theory and code
| Concept | Code |
|---|---|
| Grammar, precedence | `lexer.py`, `parser.py` |
| Thompson's construction | `thompson.py` |
| ε-closure, move | `subset_construction.py` |
| DFA state = subset of NFA states | `convert_nfa_to_dfa` (frozenset → name) |
| Partition method P0, P1… and table filling | `minimization.py` |
| Language equivalence | `equivalence.py` |

## Verification
`pytest` covers parsing and 16 invalid inputs, Thompson structure, closure/move, subset construction, minimization on a textbook DFA and 7 other expressions, exhaustive comparison of NFA/DFA/minimized DFA against Python's `re` (test only) for all strings up to length 7, and the API including PDF generation.

## Design decisions & limitations
See README ("Known limitations"). Concatenation uses an ε-link (keeps fragments independent, easy to display).
