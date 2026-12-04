import os
"""Application-wide settings and safety limits."""

# The one regular expression this website works on.
ASSIGNED_EXPRESSION = "dfg + d(f + ff + fff)*g + gd"

# Safety limits so a hostile / huge input cannot freeze the server.
MAX_EXPRESSION_LENGTH = 200
MAX_DFA_STATES = 500
MAX_TEST_STRINGS = 50
MAX_TEST_STRING_LENGTH = 200

# Origins allowed to call the API from a browser (Vite dev / preview servers).
CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]

PROJECT_INFO = {
    "title": "Automata Studio",
    "subtitle": "RE to NFA, DFA & Minimized DFA Visualizer",
    "student": "Muhammad Jabbar",
    "course": "Theory of Automata (TOA)",
    "university": "Riphah International University",
}
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN")

if FRONTEND_ORIGIN:
    CORS_ORIGINS.append(FRONTEND_ORIGIN.rstrip("/"))