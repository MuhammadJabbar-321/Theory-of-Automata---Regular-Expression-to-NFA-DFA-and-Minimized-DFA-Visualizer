# Automata Studio — RE to NFA, DFA & Minimized DFA Visualizer

**Course:** Theory of Automata (TOA) · **Student:** Muhammad Jabbar · **Riphah International University**

**Regular expression:** `dfg + d(f + ff + fff)*g + gd` (the site is built around this one expression)

A web application that converts a regular expression into an ε-NFA (Thompson's construction), a DFA (subset construction) and a minimal DFA (table-filling), and shows every step with tables, interactive diagrams, a string simulator and a PDF report. All automata algorithms are written from scratch in Python; no automata library is used.

## Features
The methods follow the lecture slides (Weeks 3–5, "Conversion from NFA to DFA"):
- **RE → NFA** by Thompson's construction, with every construction step and the ε-transition table
- **NFA → DFA** by the class method: Q′ = φ; add the start state (with ε-closure); add every new set of states found; final states = sets containing the NFA's final state; φ = dead/trap state
- **DFA minimization** by the class partition method (eliminate dead/inaccessible states → P0 → P1 … until Pk = Pk-1 → merge), displayed as "0 Equivalence, 1 Equivalence …"; **table filling (Myhill–Nerode)** runs as a cross-check and must agree
- **Search bar:** enter the project expression to unlock the results; any other expression is refused with a message
- Interactive diagrams (zoom, pan, drag, state details, PNG/SVG export); start = green, final = double circle
- **String tester:** enter any strings; step-by-step trace on the NFA, DFA and minimal DFA; the path is highlighted on the diagram
- Transition tables (copy / CSV), theory page, PDF report generated from the real results, light/dark theme

## Technologies
Frontend: React 18, TypeScript, Vite, Tailwind CSS 3, React Flow (`@xyflow/react`), dagre (layout only), TanStack Query (data loading), Zustand (app state), Sonner (notifications), PapaParse + file-saver + copy-to-clipboard (CSV, downloads, copy), Lucide, Vitest.
The automata algorithms themselves (parser, Thompson, subset construction, minimization, simulation) are hand-written Python; libraries are used only for generic tasks such as the web server, PDF, UI state and file export.
Backend: Python 3.10+, FastAPI, Pydantic, ReportLab (PDF), Pytest.

## Project structure
```
automata-studio/
├── backend/
│   ├── app/
│   │   ├── algorithms/   ast.py lexer.py parser.py automata.py thompson.py
│   │   │                 subset_construction.py minimization.py equivalence.py simulator.py
│   │   ├── api/routes.py            HTTP endpoints (thin)
│   │   ├── core/                    config + custom errors
│   │   ├── models/schemas.py        request models
│   │   ├── services/                pipeline, serializers (JSON), diagram + report (PDF)
│   │   ├── assets/fonts/            DejaVu Sans (for ε φ δ in the PDF)
│   │   └── main.py
│   ├── tests/  requirements.txt  pytest.ini
├── frontend/   src/{components,pages,context,services,types,utils}  package.json vite.config.ts …
├── docs/       project-documentation.md  algorithms.md  user-guide.md
└── README.md
```
`automata.py` (shared NFA/DFA data classes), `services/` and `assets/` are additions to the suggested layout: they keep algorithm code free of HTTP and PDF concerns.

## Prerequisites
- Python 3.10 or newer (`python --version`)
- Node.js 18 or newer (`node --version`)
- Visual Studio Code (optional)

## Run in VS Code (two terminals)
Open the `automata-studio` folder in VS Code, then **Terminal → New Terminal** twice.

**Terminal 1 — backend**
```bash
cd backend
python -m venv venv
# Windows (PowerShell):  venv\Scripts\Activate.ps1      (cmd: venv\Scripts\activate)
# macOS / Linux:         source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API: http://127.0.0.1:8000 · interactive docs: http://127.0.0.1:8000/docs

**Terminal 2 — frontend**
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. The Vite dev server proxies `/api` to the backend, so no configuration is needed.

### Single-server mode (optional)
```bash
cd frontend && npm run build        # creates frontend/dist
cd ../backend && uvicorn app.main:app
```
Then open http://127.0.0.1:8000 — the backend serves the built frontend.

## Run the tests
```bash
cd backend && pytest -v            # 81 tests: parser, Thompson, closure, subset, minimization, API
cd frontend && npm test            # Vitest: CSV + layout utilities
cd frontend && npm run build       # type-checks and builds
```

## Common problems
| Problem | Fix |
|---|---|
| UI says "Cannot reach the backend" | Start the backend (Terminal 1) and keep it running on port 8000 |
| `Activate.ps1 cannot be loaded` (Windows) | Run `Set-ExecutionPolicy -Scope Process Bypass`, or use `venv\Scripts\activate.bat` in cmd |
| `ModuleNotFoundError: app` | Run `uvicorn` from inside the `backend` folder |
| Port 8000 / 5173 busy | `uvicorn app.main:app --port 8001` and change the proxy target in `frontend/vite.config.ts` |
| `pip` not found | Use `python -m pip install -r requirements.txt` |
| Blank diagram after resizing | Press the zoom "fit view" control (bottom-left of the diagram) |

## What the assigned expression produces
Language: `{ dfⁿg : n ≥ 0 } ∪ { gd }` (`d(f+ff+fff)*g` already contains `dfg` and `dg`).
36 NFA states → 10 DFA states (incl. dead state φ) → dead state removed (Step 1) → **4 minimal states**: `A`, `BDGI`, `C`, `EFH`.
Accepted: `dfg dg dffg dfffg gd` · Rejected: `df fg dd dgg`.

## Known limitations
- The site works on the one fixed expression; other expressions are not accepted (the algorithms themselves are generic and covered by tests with other expressions).
- Thompson's construction (required by the project brief) is not in the slides; the NFA→DFA and minimization steps follow the slides.
- One character = one symbol (`dfg` means d·f·g). Unicode / multi-character symbols are not supported.
- Large NFAs use a generic automatic layout; drag nodes if edges overlap.
