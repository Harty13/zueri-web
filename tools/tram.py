"""The tram on the quay: a VBZ Flexity Zürich (Be 6/8) in the app's look.

Drawn like the app's Letzti-Verbindig figure (zurich-app-design 25-hut/tram, tools/gen_tram.py
`flexity`, and TramFigure.swift in the app): flat shapes without outlines, paper instead of pure
white, VBZ blue #1C4FA8 as in the 3D models, ink for joints, hood and running gear. The app only
shows the nose module and the next body; here the whole car stands on the Limmatquai, 42.9 m:
cab module, suspended body, short bogie module (with the pantograph 16.5 m behind the nose),
suspended body, bogie module, suspended body, rear cab module.

Units are metres, y up, the nose at x = 0, the rail at y = 0; the page scales and flips the group.
Two variants: `day` (dark glass) and `lit` (Abig, Nacht: warm panes with seat backs and a few
passengers, headlight and tail light on).
"""

TINTE = "#0E0E14"
PAPIER = "#F6F2E8"
LINIE = "#E4DED0"
VBZ = "#1C4FA8"
GLASS = "#283043"
GLASS_HI = "#3B465E"
ROOFBOX = "#8A91A0"
METAL = "#2B3140"
METAL_LIT = "#8F929C"
HEAD_DAY = "#E6DFC6"
HEAD_LIT = "#FFF3D4"
LIT_TOP = "#FFE9B8"
LIT_LOW = "#FFC77A"
SEAT_LIT = "#E0964F"
HEADS = "#8A4826"
TAIL = "#C8322A"
LINE4 = "#11296F"            # line 4 runs the Limmatquai with Flexitys

K = 1.35                     # ring units per metre: small, about 58 units long on the 1440-unit ring
LENGTH = 42.9
ROOF = 3.57
J = 0.96                     # a joint (bellows)
# module spans from the nose: cab, S, M, S, M, S, cab
CAB = 6.72
S_LEN = 5.95
M_LEN = (LENGTH - 2 * CAB - 3 * S_LEN - 6 * J) / 2


def spans():
    out, x = [], 0.0
    for kind, ln in [("cab", CAB), ("s", S_LEN), ("m", M_LEN), ("s", S_LEN), ("m", M_LEN), ("s", S_LEN), ("cab", CAB)]:
        out.append((kind, x, x + ln))
        x += ln + J
    return out


def R(x0, y0, x1, y1, fill, r=0.0, op=1.0):
    x0, x1 = min(x0, x1), max(x0, x1)
    y0, y1 = min(y0, y1), max(y0, y1)
    rr = ' rx="%g"' % r if r else ""
    o = ' opacity="%g"' % op if op != 1 else ""
    return '<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f"%s fill="%s"%s/>' % (x0, y0, x1 - x0, y1 - y0, rr, fill, o)


def P(pts, fill, op=1.0):
    o = ' opacity="%g"' % op if op != 1 else ""
    return '<polygon points="%s" fill="%s"%s/>' % (" ".join("%.2f,%.2f" % p for p in pts), fill, o)


def L(d, stroke, w):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%g" stroke-linecap="round" stroke-linejoin="round"/>' % (d, stroke, w)


def C(cx, cy, r, fill):
    return '<circle cx="%.2f" cy="%.2f" r="%.2f" fill="%s"/>' % (cx, cy, r, fill)


def bands(x0, x1):
    """The Flexity's side: blue skirt to 1.30, black window band 1.36-2.70, white fascia, light roof edge."""
    return [R(x0, 0, x1, 3.6, PAPIER), R(x0, 0, x1, 1.30, VBZ), R(x0, 1.36, x1, 2.70, TINTE), R(x0, 3.40, x1, 3.6, LINIE)]


def panes(x0, x1, lit, people, n):
    """n equal passenger panes between x0 and x1: dark glass by day, warm with seat backs after dark."""
    out, gap = [], 0.3
    w = (x1 - x0 - gap * (n - 1)) / n
    for i in range(n):
        a = x0 + i * (w + gap)
        b = a + w
        if not lit:
            out.append(R(a, 1.5, b, 2.6, GLASS, 0.06))
            continue
        out.append(R(a, 1.5, b, 2.6, "url(#tram-glow-pane)", 0.06))
        k = max(1, int(round(w / 0.62)))
        for j in range(k):
            cx = a + (j + 0.5) * w / k
            out.append(R(cx - 0.2, 1.5, cx + 0.2, 1.86, SEAT_LIT, 0.1))
        for px in people:
            if a + 0.3 < px < b - 0.3:
                out.append(R(px - 0.24, 1.5, px + 0.24, 2.0, HEADS, 0.18) + C(px, 2.18, 0.17, HEADS))
    return out


def cab_module(cid, lit, front):
    """The nose module (front) or its twin at the tail, drawn nose-left; the tail is mirrored by the caller."""
    s1 = "M6.75 0.12 L0.28 0.12 Q0.0 0.12 0.0 0.42 L0.06 1.32 L0.24 2.72 L0.4 3.38 Q0.5 3.57 0.85 3.57 L6.75 3.57 Z"
    parts = bands(-0.2, 7)
    parts.append(R(-0.2, 1.36, 2.9, 3.40, TINTE))                          # the black hood over the cab
    parts.append(P([(0.02, 1.45), (0.2, 1.45), (0.42, 3.3), (0.27, 3.3)], GLASS_HI, 0.9))
    if front:
        parts.append(P([(0.25, 2.96), (0.42, 2.96), (0.47, 3.30), (0.32, 3.30)], LINE4))
    out = ['<clipPath id="%s"><path d="%s"/></clipPath>' % (cid, s1), '<g clip-path="url(#%s)">%s</g>' % (cid, "".join(parts))]
    if front:
        out.append(R(0.06, 0.86, 0.42, 1.1, HEAD_LIT if lit else HEAD_DAY, 0.12))
        if lit:
            out.append('<circle cx="0.24" cy="0.98" r="1.1" fill="url(#tram-glow-head)"/>')
    else:
        out.append(R(0.08, 0.9, 0.36, 1.08, TAIL if lit else "#6E2A2A", 0.09))
        if lit:
            out.append('<circle cx="0.22" cy="0.99" r="0.8" fill="url(#tram-glow-tail)"/>')
    out.append(R(0.55, 1.5, 1.95, 2.6, GLASS, 0.05))                        # the cab's side window stays dark
    out.append(R(2.25, 1.5, 2.9, 2.6, GLASS, 0.05))
    out.extend(panes(3.2, 6.4, lit, (3.9,) if front else (5.6,), 2))
    out.append(R(3.5, -0.02, 6.3, 0.16, TINTE, 0.04))                       # the bogie's frame under the skirt
    out.append(R(1.2, 3.57, 2.7, 3.72, ROOFBOX, 0.05))
    return out


def figure(lit):
    sp = spans()
    out = []
    # the skirt line under all bodies, and the joints
    out.append(R(0.3, 0.0, LENGTH - 0.3, 0.14, TINTE))
    for (_, _, x1), (_, nx0, _) in zip(sp, sp[1:]):
        out.append(R(x1 - 0.03, 0.14, nx0 + 0.03, 3.46, TINTE))
    people = {1: (9.6,), 3: (25.2, 27.4), 5: (33.0,)}
    for i, (kind, x0, x1) in enumerate(sp):
        if kind == "cab":
            continue
        out.extend(bands_clip(x0, x1))
        if kind == "s":
            out.extend(panes(x0 + 0.45, x1 - 0.45, lit, people.get(i, ()), 3))
            out.append(R(x0 + 0.75, 3.57, x1 - 0.75, 3.70, ROOFBOX, 0.05))
        else:
            out.extend(panes(x0 + 0.35, x1 - 0.35, lit, (), 1))
            out.append(R(x0 + 0.2, -0.02, x1 - 0.2, 0.16, TINTE, 0.04))   # the bogie under the short module
    tag = "lit" if lit else "day"
    out.extend(cab_module("tram-c1-" + tag, lit, True))
    out.append('<g transform="translate(%.2f 0) scale(-1 1)">%s</g>' % (LENGTH, "".join(cab_module("tram-c2-" + tag, lit, False))))
    # the single-arm pantograph on the first bogie module, 16.5 m behind the nose
    m = METAL_LIT if lit else METAL
    out.append(R(15.4, 3.57, 17.6, 3.68, m, 0.03))
    out.append(L("M17.1 3.66 L15.7 4.75 L17.3 5.6", m, 0.16))
    out.append(L("M16.75 5.63 H17.85", m, 0.2))
    return "".join(out)


def bands_clip(x0, x1):
    """A body's bands, exactly as wide as the body (its corners are square)."""
    b = bands(x0, x1)
    b[0] = R(x0, 0.12, x1, 3.57, PAPIER)
    b[1] = R(x0, 0.12, x1, 1.30, VBZ)
    b[3] = R(x0, 3.40, x1, 3.57, LINIE)
    return b


def svg_defs():
    """Gradients and the two variants, for the ring's <defs>. #tramfig is in ring units: nose at x 0, rail at y 0."""
    grads = ('<linearGradient id="tram-glow-pane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/>'
             '<stop offset="1" stop-color="%s"/></linearGradient>' % (LIT_LOW, LIT_TOP) +
             '<radialGradient id="tram-glow-head"><stop offset="0" stop-color="%s" stop-opacity=".9"/>'
             '<stop offset=".35" stop-color="#FFD27A" stop-opacity=".45"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/>'
             '</radialGradient>' % HEAD_LIT +
             '<radialGradient id="tram-glow-tail"><stop offset="0" stop-color="#FF6A55" stop-opacity=".8"/>'
             '<stop offset="1" stop-color="#FF6A55" stop-opacity="0"/></radialGradient>')
    return (grads + '<g id="tramfig" transform="scale(%g %g)"><g id="tram-day">%s</g><g id="tram-lit" display="none">%s</g></g>'
            % (K, -K, figure(False), figure(True)))
