"""PDF project report built with ReportLab.  Every table and diagram comes from the real algorithm output."""
from __future__ import annotations

from datetime import date
from io import BytesIO
from pathlib import Path
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.core.config import PROJECT_INFO
from app.services.diagram import build_drawing

_FONT_DIR = Path(__file__).resolve().parents[1] / "assets" / "fonts"
_ACCENT = colors.HexColor("#1d4ed8")
_GRID = colors.HexColor("#cbd5e1")


def _register_fonts() -> tuple[str, str]:
    """Register DejaVu (supports ε δ ∅ →); fall back to Helvetica if the files are missing."""
    try:
        pdfmetrics.registerFont(TTFont("DejaVuSans", str(_FONT_DIR / "DejaVuSans.ttf")))
        pdfmetrics.registerFont(TTFont("DejaVuSans-Bold", str(_FONT_DIR / "DejaVuSans-Bold.ttf")))
        pdfmetrics.registerFontFamily("DejaVuSans", normal="DejaVuSans", bold="DejaVuSans-Bold")
        return "DejaVuSans", "DejaVuSans-Bold"
    except Exception:  # pragma: no cover - only when assets are missing
        return "Helvetica", "Helvetica-Bold"


def _styles(body: str, bold: str) -> dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle("t", parent=base["Title"], fontName=bold, fontSize=22, textColor=_ACCENT, spaceAfter=4),
        "h1": ParagraphStyle("h1", parent=base["Heading1"], fontName=bold, fontSize=14, textColor=_ACCENT, spaceBefore=6, spaceAfter=6),
        "h2": ParagraphStyle("h2", parent=base["Heading2"], fontName=bold, fontSize=10.5, spaceBefore=8, spaceAfter=4),
        "body": ParagraphStyle("b", parent=base["BodyText"], fontName=body, fontSize=9, leading=12.5),
        "small": ParagraphStyle("s", parent=base["BodyText"], fontName=body, fontSize=7.5, leading=9.5),
        "cell": ParagraphStyle("c", parent=base["BodyText"], fontName=body, fontSize=7.5, leading=9),
        "mono": ParagraphStyle("m", parent=base["BodyText"], fontName=body, fontSize=8.5, leading=11),
    }


def _table(data: list[list[Any]], font: str, bold: str, col_widths=None, header_rows: int = 1) -> Table:
    table = Table(data, colWidths=col_widths, repeatRows=header_rows)
    table.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), font), ("FONTSIZE", (0, 0), (-1, -1), 7.5),
        ("FONTNAME", (0, 0), (-1, header_rows - 1), bold),
        ("BACKGROUND", (0, 0), (-1, header_rows - 1), colors.HexColor("#e0e7ff")),
        ("GRID", (0, 0), (-1, -1), 0.4, _GRID),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, header_rows), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5), ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
    ]))
    return table


def _state_label(row: dict[str, Any]) -> str:
    return ("→" if row["is_start"] else "") + ("*" if row["is_final"] else "") + row["state"]


def _transition_table(view: dict[str, Any], font: str, bold: str, empty: str = "—") -> Table:
    columns = view["table"]["columns"]
    data: list[list[Any]] = [["State", *columns]]
    for row in view["table"]["rows"]:
        cells = []
        for symbol in columns:
            targets = row["cells"][symbol]
            if view["kind"] == "nfa":
                cells.append("{" + ", ".join(targets) + "}" if targets else empty)
            else:
                cells.append(targets[0] if targets else empty)
        data.append([_state_label(row), *cells])
    width = min(260 * mm, 40 * mm + 24 * mm * len(columns))
    return _table(data, font, bold, [40 * mm] + [(width - 40 * mm) / len(columns)] * len(columns))


def _ast_lines(node: dict[str, Any], depth: int = 0) -> list[str]:
    names = {"union": "Union (+)", "concat": "Concat (·)", "star": "Star (*)", "symbol": "Symbol"}
    label = f"{names[node['type']]} '{node['label']}'" if node["type"] == "symbol" else names[node["type"]]
    lines = ["&nbsp;" * (4 * depth) + label]
    for child in node["children"]:
        lines.extend(_ast_lines(child, depth + 1))
    return lines


def build_report_pdf(data: dict[str, Any], simulations: list[dict[str, Any]]) -> bytes:
    font, bold = _register_fonts()
    st = _styles(font, bold)
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=landscape(A4), leftMargin=14 * mm, rightMargin=14 * mm,
                            topMargin=14 * mm, bottomMargin=14 * mm,
                            title="Automata Studio Report", author=PROJECT_INFO["student"])
    P = lambda text, style="body": Paragraph(text, st[style])  # noqa: E731
    story: list[Any] = []
    nfa, dfa, mini = data["nfa"], data["dfa"], data["minimization"]
    summary = data["summary"]

    # ---- Title page ---------------------------------------------------------------
    story += [P("Automata Studio", "title"), P("RE to NFA, DFA &amp; Minimized DFA — Project Report", "h1"),
              _table([["Student", PROJECT_INFO["student"]],
                      ["Course", PROJECT_INFO["course"]], ["University", PROJECT_INFO["university"]],
                      ["Date", date.today().isoformat()]], font, bold, [45 * mm, 120 * mm], header_rows=0),
              Spacer(1, 8), P("1. Input regular expression", "h1"),
              P(f"<b>Expression:</b> {data['expression']}", "mono"),
              P(f"<b>Normalised form:</b> {data['normalized']}", "mono"),
              P(f"<b>Alphabet Σ:</b> {{{', '.join(data['alphabet'])}}}", "mono"),
              Spacer(1, 4),
              P("Grammar: expression ::= term ('+' term)* ; term ::= factor+ ; factor ::= atom '*'? ; "
                "atom ::= SYMBOL | '(' expression ')'. Precedence: star &gt; concatenation &gt; union.", "small"),
              Spacer(1, 6),
              _table([["NFA states", "NFA transitions", "DFA states", "Minimized DFA states", "States saved"],
                      [summary["nfa_states"], summary["nfa_transitions"], summary["dfa_states"],
                       summary["min_dfa_states"], summary["states_saved"]]], font, bold),
              Spacer(1, 6), P("Abstract syntax tree", "h2"),
              P("<br/>".join(_ast_lines(data["ast"])), "mono"), PageBreak()]

    # ---- NFA construction ---------------------------------------------------------------
    story += [P("2. NFA — construction from the expression", "h1"),
              P("Every symbol of the expression becomes one NFA state. For each part of the syntax tree we find the "
                "states that can come first (First) and last (Last), and which state can follow which. "
                "Every transition of the NFA reads exactly one input symbol.", "body"), Spacer(1, 4)]
    steps = [["#", "Rule", "Sub-expression", "New states", "Transitions added", "First", "Last"]]
    for s in nfa["steps"]:
        added = ", ".join(f"{t['source']}-{t['symbol']}→{t['target']}" for t in s["transitions"])
        steps.append([s["index"], s["rule"], Paragraph(s["expression"], st["cell"]), ", ".join(s["new_states"]) or "—",
                      Paragraph(added or "—", st["cell"]), Paragraph(", ".join(s["first"]) or "—", st["cell"]),
                      Paragraph(", ".join(s["last"]) or "—", st["cell"])])
    story += [_table(steps, font, bold, [10 * mm, 18 * mm, 55 * mm, 25 * mm, 80 * mm, 32 * mm, 32 * mm]),
              Spacer(1, 6), P("NFA transition table (→ start, * accept)", "h2"), _transition_table(nfa, font, bold),
              PageBreak(), P("NFA state diagram", "h2"), build_drawing(nfa, font=font), PageBreak()]

    # ---- Subset construction -------------------------------------------------------------
    story += [P("3. DFA — Subset construction", "h1"),
              P("Each DFA state is a set of NFA states: start = {NFA start state}; transitions are "
                "move(S, a); a DFA state accepts when it contains an NFA accepting state.", "body"),
              Spacer(1, 4), P("DFA state → NFA states", "h2")]
    mapping = [["DFA state", "NFA states", "Role"]]
    for s in dfa["states"]:
        role = ", ".join(r for r, on in (("start", s["is_start"]), ("accepting", s["is_final"]),
                                         ("dead (trap)", s["is_dead"])) if on) or "—"
        mapping.append([s["id"], "{" + ", ".join(s["members"]) + "}" if s["members"] else "φ", role])
    story += [_table(mapping, font, bold, [30 * mm, 140 * mm, 50 * mm]), P("Construction steps", "h2")]
    sub = [["Step", "From", "On", "move()", "Result"]]
    for i, s in enumerate(dfa["steps"], start=1):
        sub.append([i, s["source"] or "start", s["symbol"] or "—",
                    Paragraph(", ".join(s["move"]) or "φ", st["cell"]),
                    s["target"] + (" (new)" if s["is_new"] else "")])
    story += [_table(sub, font, bold, [12 * mm, 20 * mm, 12 * mm, 150 * mm, 25 * mm]),
              Spacer(1, 6), P("DFA transition table (→ start, * accepting)", "h2"), _transition_table(dfa, font, bold),
              PageBreak(), P("DFA state diagram", "h2"), build_drawing(dfa, hide_dead=False, font=font),
              P("The dead state φ is drawn dashed; its incoming transitions are grey and dashed.", "small"), PageBreak()]

    # ---- Minimization ------------------------------------------------------------------------
    story += [P("4. DFA minimization (as taught in class)", "h1"),
              P("<b>Method 1 — equivalence theorem (partitioning).</b> Step 1: eliminate dead and inaccessible states. "
                "Step 2: draw the transition table. Step 3: P0 = {non-final}, {final}. Steps 4–5: split blocks whose "
                "states reach different blocks, until Pk = Pk-1. Step 6: merge the states of each block.", "body"),
              P(f"<b>Inaccessible states removed:</b> {', '.join(mini['removed_unreachable']) or 'none'}. "
                f"<b>Dead states removed:</b> {', '.join(mini['removed_dead']) or 'none'}.", "body"),
              Spacer(1, 4), P("DFA after removing dead states (Step 2 table)", "h2"), _transition_table(mini["live"], font, bold, "φ")]
    part = [["Partition", "Blocks"]]
    for p_ in mini["partition_steps"]:
        part.append([f"P{p_['k']}" + (" (= previous, stop)" if p_["stable"] else ""),
                     "   ".join("{" + ", ".join(b) + "}" for b in p_["blocks"])])
    story += [P("Partitions", "h2"), _table(part, font, bold, [45 * mm, 200 * mm])]
    groups = [["Minimized state", "Merged DFA states", "Merged?"]]
    for g in mini["groups"]:
        groups.append([g["name"], "{" + ", ".join(g["members"]) + "}", "yes" if g["merged"] else "no"])
    story += [P("Merged states (Step 6)", "h2"), _table(groups, font, bold, [40 * mm, 120 * mm, 30 * mm]),
              PageBreak(), P("DFA before minimization", "h2"), _transition_table(mini["original"], font, bold, "φ"),
              P("Minimized DFA (φ = missing transition, i.e. the removed dead state)", "h2"),
              _transition_table(mini["minimized"], font, bold, "φ"),
              PageBreak(), P("Minimized DFA state diagram", "h2"), build_drawing(mini["minimized"], hide_dead=False, font=font),
              Spacer(1, 6),
              P("<b>Equivalence check:</b> " +
                ("the original DFA and the minimized DFA accept exactly the same language."
                 if data["equivalence"]["equivalent"] else
                 f"MISMATCH — differing string: '{data['equivalence']['counterexample']}'."), "body"),
              PageBreak(), P("<b>Method 2 — table filling (Myhill–Nerode)</b>, used as a cross-check on the complete DFA.", "body")]
    for rnd in mini["rounds"]:
        story.append(P(f"Round {rnd['index']}: {rnd['description']}", "h2"))
        if rnd["marked"]:
            rows = [["Pair", "Reason", "Distinguishing string"]]
            for m in rnd["marked"]:
                rows.append([f"({m['first']}, {m['second']})", Paragraph(m["reason"], st["cell"]), m["distinguisher"]])
            story.append(_table(rows, font, bold, [30 * mm, 170 * mm, 40 * mm]))
        else:
            story.append(P("No new pairs marked.", "body"))
    story.append(P("Both methods " + ("found the same equivalent states." if mini["methods_agree"] else "DISAGREE."), "body"))
    story.append(PageBreak())

    # ---- Simulation -----------------------------------------------------------------------------------
    story.append(P("5. String simulation results", "h1"))
    if simulations:
        rows = [["Input", "NFA", "DFA", "Min. DFA", "DFA path", "Agree"]]
        for s in simulations:
            path = " ".join(f"{t['source']}-{t['symbol']}→{t['target'] or '✗'}" for t in s["dfa"]["steps"]) or "(empty string)"
            verdict = lambda ok: "ACCEPT" if ok else "REJECT"  # noqa: E731
            rows.append([s["input"] or "ε", verdict(s["nfa_accepted"]), verdict(s["dfa"]["accepted"]),
                         verdict(s["min_dfa"]["accepted"]), Paragraph(f"{s['dfa']['final_state'] and path}", st["cell"]),
                         "yes" if s["consistent"] else "NO"])
        story.append(_table(rows, font, bold, [30 * mm, 22 * mm, 22 * mm, 22 * mm, 120 * mm, 18 * mm]))
    else:
        story.append(P("No test strings were supplied when this report was generated.", "body"))

    # ---- Theory <-> implementation ---------------------------------------------------------------------------
    story += [Spacer(1, 10), P("6. Connection between theory and implementation", "h1")]
    mapping_rows = [["Automata concept", "Where it lives in the code"],
                    ["Regular expression grammar, precedence", "algorithms/lexer.py, parser.py (recursive descent, one method per grammar rule)"],
                    ["RE → NFA (First / Last / follow)", "algorithms/nfa_construction.py (_Builder.build — one case per AST node)"],
                    ["move(S, a)", "algorithms/subset_construction.py: move()"],
                    ["DFA states = subsets of NFA states", "convert_nfa_to_dfa(): dictionary frozenset → DFA state name"],
                    ["Distinguishable / equivalent states", "algorithms/minimization.py: partition refinement P0, P1, … (+ table-filling cross-check)"],
                    ["Language equivalence", "algorithms/equivalence.py: product-automaton search"]]
    story.append(_table([[Paragraph(str(c), st["cell"]) for c in r] for r in mapping_rows], font, bold, [80 * mm, 160 * mm]))

    doc.build(story)
    return buffer.getvalue()
