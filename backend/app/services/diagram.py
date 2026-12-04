"""Draws an automaton (from a serialized view) as a vector ``Drawing`` for the PDF report.

Layout: breadth-first layers from the start state, laid out left to right.  Every edge is a
gentle arc (opposite directions bend to opposite sides) so parallel/back edges stay readable.
"""
from __future__ import annotations

import math
from collections import deque
from typing import Any

from reportlab.graphics.shapes import Circle, Drawing, Line, Path, Polygon, String
from reportlab.lib import colors

RADIUS = 15
GREEN = colors.HexColor("#86efac")
INK = colors.HexColor("#1e293b")
EDGE = colors.HexColor("#475569")
FINAL_RING = colors.HexColor("#1d4ed8")


def _unit(dx: float, dy: float) -> tuple[float, float]:
    length = math.hypot(dx, dy) or 1.0
    return dx / length, dy / length


def _arrow_head(drawing: Drawing, tip: tuple[float, float], direction: tuple[float, float], size: float = 5) -> None:
    ux, uy = direction
    left = (tip[0] - size * ux + size * 0.5 * uy, tip[1] - size * uy - size * 0.5 * ux)
    right = (tip[0] - size * ux - size * 0.5 * uy, tip[1] - size * uy + size * 0.5 * ux)
    drawing.add(Polygon([*tip, *left, *right], fillColor=EDGE, strokeColor=EDGE, strokeWidth=0.3))


def _layers(ids: list[str], edges: list[dict[str, Any]], start: str) -> dict[str, int]:
    adjacency: dict[str, list[str]] = {i: [] for i in ids}
    for e in edges:
        adjacency[e["source"]].append(e["target"])
    layer = {start: 0}
    queue = deque([start])
    while queue:
        cur = queue.popleft()
        for nxt in adjacency[cur]:
            if nxt not in layer:
                layer[nxt] = layer[cur] + 1
                queue.append(nxt)
    for i in ids:  # states not reachable from start (should not happen) go to the last layer
        layer.setdefault(i, max(layer.values()) + 1)
    return layer


def build_drawing(view: dict[str, Any], hide_dead: bool = True, max_width: float = 770, max_height: float = 330,
                  font: str = "DejaVuSans") -> Drawing:
    states = [s for s in view["states"] if not (hide_dead and s["is_dead"])]
    ids_all = [s["id"] for s in states]
    keep = set(ids_all)
    edges = [e for e in view["edges"] if e["source"] in keep and e["target"] in keep]
    dead_ids = {s["id"] for s in states if s["is_dead"]}
    ids = [i for i in ids_all if i not in dead_ids]  # dead states get their own row below
    main_edges = [e for e in edges if e["source"] not in dead_ids and e["target"] not in dead_ids]
    layer_of = _layers(ids, main_edges, view["start"])

    columns: dict[int, list[str]] = {}
    for i in ids:
        columns.setdefault(layer_of[i], []).append(i)
    dx, dy, margin = 100, 70, 40
    tallest = max(len(c) for c in columns.values())
    width = (max(columns) * dx) + 2 * margin
    height = (tallest - 1) * dy + 2 * margin + 40 + (80 if dead_ids else 0)
    pos: dict[str, tuple[float, float]] = {}
    for layer, members in columns.items():
        offset = (tallest - len(members)) / 2
        for row, state_id in enumerate(members):
            pos[state_id] = (margin + layer * dx, height - margin - 6 - (row + offset) * dy)

    dead_list = sorted(dead_ids)
    # Put the dead row in a GAP between two columns (nearest the middle) so incoming lines never cross a node.
    gaps = [margin + (k + 0.5) * dx for k in range(max(columns))] or [width / 2]
    dead_x = min(gaps, key=lambda g: abs(g - width / 2))
    for k, state_id in enumerate(dead_list):
        pos[state_id] = (dead_x + (k - (len(dead_list) - 1) / 2) * dx, 52)
    drawing = Drawing(width, height)
    reverse = {(e["target"], e["source"]) for e in edges}

    for e in edges:
        src, dst, label = e["source"], e["target"], e["label"]
        to_dead = dst in dead_ids
        stroke = colors.HexColor("#94a3b8") if to_dead else EDGE
        dash = [3, 2] if to_dead else None
        (x1, y1), (x2, y2) = pos[src], pos[dst]
        if src == dst and src in dead_ids:  # self loop UNDER the dead state
            bottom = y1 - RADIUS
            path = Path(strokeColor=stroke, strokeWidth=0.9, fillColor=None, strokeDashArray=dash)
            path.moveTo(x1 - 7, bottom + 1)
            path.curveTo(x1 - 26, bottom - 32, x1 + 26, bottom - 32, x1 + 7, bottom + 1)
            drawing.add(path)
            _arrow_head(drawing, (x1 + 7, bottom + 1), _unit(0.2, 1))
            drawing.add(String(x1, bottom - 33, label, fontName=font, fontSize=8, textAnchor="middle", fillColor=INK))
            continue
        if src == dst:  # self loop above the node
            top = y1 + RADIUS
            path = Path(strokeColor=stroke, strokeWidth=0.9, fillColor=None, strokeDashArray=dash)
            path.moveTo(x1 - 7, top - 1)
            path.curveTo(x1 - 26, top + 32, x1 + 26, top + 32, x1 + 7, top - 1)
            drawing.add(path)
            _arrow_head(drawing, (x1 + 7, top - 1), _unit(0.2, -1))
            drawing.add(String(x1, top + 27, label, fontName=font, fontSize=8, textAnchor="middle", fillColor=INK))
            continue
        dist = math.hypot(x2 - x1, y2 - y1)
        straight = dst in dead_ids or ((src, dst) not in reverse and layer_of.get(dst, 0) - layer_of.get(src, 0) == 1)
        bend = 0.0 if straight else (0.22 * dist + 6)
        ux, uy = _unit(x2 - x1, y2 - y1)
        px, py = -uy, ux  # left-hand normal in standard (y-up) coordinates
        cx, cy = (x1 + x2) / 2 + px * bend, (y1 + y2) / 2 + py * bend
        sx, sy = _unit(cx - x1, cy - y1)
        ex, ey = _unit(cx - x2, cy - y2)
        p0 = (x1 + RADIUS * sx, y1 + RADIUS * sy)
        p3 = (x2 + (RADIUS + 1) * ex, y2 + (RADIUS + 1) * ey)
        c1 = (p0[0] + 2 / 3 * (cx - p0[0]), p0[1] + 2 / 3 * (cy - p0[1]))
        c2 = (p3[0] + 2 / 3 * (cx - p3[0]), p3[1] + 2 / 3 * (cy - p3[1]))
        path = Path(strokeColor=stroke, strokeWidth=0.9, fillColor=None, strokeDashArray=dash)
        path.moveTo(*p0)
        path.curveTo(*c1, *c2, *p3)
        drawing.add(path)
        _arrow_head(drawing, p3, _unit(p3[0] - cx, p3[1] - cy))
        mx, my = 0.25 * p0[0] + 0.5 * cx + 0.25 * p3[0], 0.25 * p0[1] + 0.5 * cy + 0.25 * p3[1]
        drawing.add(String(mx, my + 2, label, fontName=font, fontSize=8, textAnchor="middle", fillColor=INK))

    for s in states:
        x, y = pos[s["id"]]
        drawing.add(Circle(x, y, RADIUS, fillColor=GREEN if s["is_start"] else colors.white,
                           strokeColor=FINAL_RING if s["is_final"] else (colors.HexColor("#94a3b8") if s["is_dead"] else INK),
                           strokeWidth=1.2, strokeDashArray=[3, 2] if s["is_dead"] else None))
        if s["is_final"]:
            drawing.add(Circle(x, y, RADIUS - 3, fillColor=None, strokeColor=FINAL_RING, strokeWidth=1.2))
        drawing.add(String(x, y - 2.5, s["label"], fontName=font, fontSize=8.5, textAnchor="middle", fillColor=INK))
    # entry arrow into the start state
    sx0, sy0 = pos[view["start"]]
    drawing.add(Line(sx0 - RADIUS - 18, sy0, sx0 - RADIUS - 1, sy0, strokeColor=EDGE, strokeWidth=0.8))
    _arrow_head(drawing, (sx0 - RADIUS - 1, sy0), (1, 0))

    scale = min(1.0, max_width / width, max_height / height)
    drawing.scale(scale, scale)
    drawing.width, drawing.height = width * scale, height * scale
    return drawing
