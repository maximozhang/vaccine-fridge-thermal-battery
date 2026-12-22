"""
Shared SVG chart toolkit + the pivot figure (fig01). Imported by make_figures.py.
Original header follows.
Symposium figures for the Thermal Battery Module (TBM) concept.

Every chart is drawn from live runs of ../../models/tbm_model.py, so the figures
always match the model. Inputs there are ASSUMPTIONS; weather, outages and PV are
SYNTHETIC. Each figure carries that note in its footer.

Output: ../figures/figNN_*.svg and .png (1920 x 1080, slide-ready).
Run from the project root:
  python "vaccine-fridge-thermal-battery/symposium/src/make_figures.py"
PNG conversion uses the local Chrome install in headless mode (no extra packages).
"""
import math
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SYMP = os.path.dirname(HERE)
OUT = os.path.join(SYMP, "figures")
sys.path.insert(0, os.path.join(os.path.dirname(SYMP), "models"))
import tbm_model as tm  # noqa: E402

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
W, H = 1920, 1080

# Palette (reference instance, light mode; validated: blue/orange/aqua pass all checks,
# aqua below 3:1 contrast so every aqua mark is direct-labelled).
SURF, INK, INK2, MUTED = "#fcfcfb", "#0b0b0b", "#52514e", "#898781"
GRID, AXIS = "#e1e0d9", "#c3c2b7"
BLUE, ORANGE, AQUA = "#2a78d6", "#eb6834", "#1baf7a"     # TBM-ice / incumbent or baseline / TBM-PCM
EXIST = "#b5b3ab"                                        # existing equipment (neutral)
BAND = "#e9f0e6"                                         # +2..+8 C safe band
OFF = "#efede7"                                          # grid-off shading
FONT = "Segoe UI, Inter, Arial, sans-serif"
NOTE = "Model result. Assumed appliance parameters; synthetic weather and outages. Not measured performance."


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


class SVG:
    def __init__(self, title, subtitle="", note=NOTE):
        self.el = []
        self.title, self.subtitle, self.note = title, subtitle, note
        self.rect(0, 0, W, H, SURF)
        self.text(80, 92, title, 40, INK, 700)
        if subtitle:
            self.text(80, 136, subtitle, 24, INK2)
        if note:
            self.text(80, H - 34, note, 17, MUTED)

    def text(self, x, y, t, size=20, fill=INK, weight=400, anchor="start", italic=False):
        st = ' font-style="italic"' if italic else ""
        self.el.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" '
                       f'font-weight="{weight}" text-anchor="{anchor}"{st}>{esc(t)}</text>')

    def lines(self, x, y, rows, size=20, fill=INK, weight=400, lh=1.32, anchor="start"):
        for i, r in enumerate(rows):
            self.text(x, y + i * size * lh, r, size, fill, weight, anchor)

    def rect(self, x, y, w, h, fill, rx=0, stroke=None, sw=1, opacity=1.0, dash=None):
        s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w,0):.1f}" height="{max(h,0):.1f}" '
                       f'rx="{rx}" fill="{fill}" fill-opacity="{opacity}"{s}{d}/>')

    def line(self, x1, y1, x2, y2, stroke=AXIS, sw=1.5, dash=None, cap="round"):
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" '
                       f'stroke-width="{sw}" stroke-linecap="{cap}"{d}/>')

    def path(self, d, stroke="none", sw=2, fill="none", opacity=1.0, dash=None, join="round"):
        ds = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<path d="{d}" stroke="{stroke}" stroke-width="{sw}" fill="{fill}" '
                       f'fill-opacity="{opacity}" stroke-linejoin="{join}" stroke-linecap="round"{ds}/>')

    def circle(self, x, y, r, fill, stroke=None, sw=2):
        s = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
        self.el.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}"{s}/>')

    def arrow(self, x1, y1, x2, y2, color=INK2, sw=3, head=14):
        self.line(x1, y1, x2, y2, color, sw)
        a = math.atan2(y2 - y1, x2 - x1)
        p1 = (x2 - head * math.cos(a - 0.45), y2 - head * math.sin(a - 0.45))
        p2 = (x2 - head * math.cos(a + 0.45), y2 - head * math.sin(a + 0.45))
        self.path(f"M{x2:.1f},{y2:.1f} L{p1[0]:.1f},{p1[1]:.1f} L{p2[0]:.1f},{p2[1]:.1f} Z", fill=color)

    def badge(self, x, y, n, color=INK):
        self.circle(x, y, 19, color)
        self.text(x, y + 7, n, 21, "#ffffff", 700, "middle")

    def save(self, name):
        body = "\n".join(self.el)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
               f'font-family="{FONT}" role="img"><title>{esc(self.title)}</title>'
               f'<desc>{esc(self.subtitle)}</desc>\n{body}\n</svg>')
        p = os.path.join(OUT, name + ".svg")
        with open(p, "w", encoding="utf-8") as f:
            f.write(svg)
        return p


class Plot:
    """Linear x/y plot area inside an SVG."""

    def __init__(self, s, x0, y0, x1, y1, xd, yd):
        self.s, self.x0, self.y0, self.x1, self.y1, self.xd, self.yd = s, x0, y0, x1, y1, xd, yd

    def X(self, v):
        return self.x0 + (v - self.xd[0]) / (self.xd[1] - self.xd[0]) * (self.x1 - self.x0)

    def Y(self, v):
        return self.y1 - (v - self.yd[0]) / (self.yd[1] - self.yd[0]) * (self.y1 - self.y0)

    def ygrid(self, ticks, fmt=str, title=None, size=19):
        for t in ticks:
            y = self.Y(t)
            self.s.line(self.x0, y, self.x1, y, GRID, 1.2)
            self.s.text(self.x0 - 14, y + 6, fmt(t), size, MUTED, 400, "end")
        if title:
            self.s.text(self.x0, self.y0 - 22, title, 20, INK2, 600)

    def xaxis(self, ticks, fmt=str, title=None, size=19):
        self.s.line(self.x0, self.y1, self.x1, self.y1, AXIS, 1.6)
        for t in ticks:
            x = self.X(t)
            self.s.line(x, self.y1, x, self.y1 + 7, AXIS, 1.6)
            self.s.text(x, self.y1 + 32, fmt(t), size, MUTED, 400, "middle")
        if title:
            self.s.text((self.x0 + self.x1) / 2, self.y1 + 70, title, 20, INK2, 600, "middle")

    def xband(self, a, b, fill=OFF, opacity=1.0):
        self.s.rect(self.X(a), self.y0, self.X(b) - self.X(a), self.y1 - self.y0, fill, opacity=opacity)

    def yband(self, a, b, fill=BAND, opacity=1.0):
        self.s.rect(self.x0, self.Y(b), self.x1 - self.x0, self.Y(a) - self.Y(b), fill, opacity=opacity)

    def series(self, xs, ys, color, sw=3, dash=None):
        pts = [(self.X(x), self.Y(max(min(y, self.yd[1]), self.yd[0]))) for x, y in zip(xs, ys)]
        d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        self.s.path(d, color, sw, dash=dash)

    def area(self, xs, lo, hi, color, opacity=0.16):
        top = [f"{self.X(x):.1f},{self.Y(y):.1f}" for x, y in zip(xs, hi)]
        bot = [f"{self.X(x):.1f},{self.Y(y):.1f}" for x, y in zip(reversed(xs), reversed(lo))]
        self.s.path("M" + " L".join(top + bot) + " Z", fill=color, opacity=opacity)


def outage_blocks(tr):
    blocks, start = [], None
    for r in tr:
        if not r["grid"] and start is None:
            start = r["t_h"]
        if r["grid"] and start is not None:
            blocks.append((start, r["t_h"]))
            start = None
    if start is not None:
        blocks.append((start, tr[-1]["t_h"]))
    return blocks


def run(host, med, scn, module=True, **kw):
    tr = []
    st = tm.simulate(host, med, scn, "hot_zone_43peak", with_module=module, trace=tr, **kw)
    return st, tr


H2, H1 = "H2_vaccine_chest", "H1_domestic_upright"


# ---------------------------------------------------------------------------
def fig01_pivot():
    h = tm.HOSTS[H2]
    cop43 = tm.carnot_cop(h["T_evap"], 43, tm.MODULE["dT_cond"], h["eta"])
    load, kwh_th, _, _ = tm.size_store(h, 72, 43.0, "ice")
    cab_kwh = tm.mean_load(h, 43.0) * 72 / 1000
    li = [(cab_kwh / cop43 + tm.COST["inv_idle_W"][i] * 72 / 1000) / tm.COST["inv_eff"] / kwh_th for i in (0, 1)]
    rows = [
        ("Geothermal plant: store working beside the existing condenser", 0.0175, 0.0175, ORANGE, "≈ 57 kWh_th per kWh_e"),
        ("Geothermal plant: full-load upper bound", 0.036, 0.036, ORANGE, "≈ 28 kWh_th per kWh_e"),
        ("Vaccine fridge: host compressor work avoided (COP 1.34, 43 °C)", 1 / cop43, 1 / cop43, BLUE, f"{1/cop43:.2f} kWh_e per kWh_th"),
        ("Vaccine fridge: Li-ion + inverter capacity replaced (72 h)", li[0], li[1], BLUE, f"{li[0]:.2f}–{li[1]:.2f} kWh_e per kWh_th"),
    ]
    s = SVG("Stored cold is worth 20–50× more as the end product",
            "Electricity-equivalent value of 1 kWh_th of stored cold, by application (kWh_e per kWh_th)",
            "Geothermal values: internal model results (research/HANDOFF.md). Fridge values: tbm_model.py Steps 1 and 6. Assumed parameters.")
    p = Plot(s, 820, 210, 1700, 900, (0, 1.2), (0, 1))
    for t in (0, 0.3, 0.6, 0.9, 1.2):
        x = p.X(t)
        s.line(x, 210, x, 900, GRID, 1.2)
        s.text(x, 935, f"{t:.2f}", 19, MUTED, 400, "middle")
    s.text(1260, 985, "kWh_e of value per kWh_th stored", 20, INK2, 600, "middle")
    bh, gap = 96, 70
    for i, (lab, lo, hi, col, val) in enumerate(rows):
        y = 245 + i * (bh + gap)
        words = lab.split(": ")
        s.text(790, y + 38, words[0], 22, INK, 650, "end")
        s.text(790, y + 70, words[1], 19, INK2, 400, "end")
        x0, x1 = p.X(0), p.X(hi)
        s.rect(x0, y + 10, max(x1 - x0, 5), bh - 20, col, rx=4)
        if hi > lo:
            s.rect(x0, y + 10, p.X(lo) - x0, bh - 20, col, rx=4)
            s.rect(p.X(lo), y + 10, x1 - p.X(lo), bh - 20, col, rx=4, opacity=0.45)
        s.text(max(x1, x0 + 5) + 16, y + 58, val, 21, INK, 600)
    s.line(820, 210, 820, 900, AXIS, 1.6)
    s.lines(1210, 300, ["Why the pivot: in a power plant, stored cold", "buys a small increment of heat-engine output.", "In a fridge, the stored cold is the product."], 21, INK2, 400, 1.4)
    s.save("fig01_pivot_value_of_cold")


def to_png(svg_path):
    png = svg_path[:-4] + ".png"
    url = "file:///" + svg_path.replace("\\", "/")
    subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", f"--window-size={W},{H}",
                    "--force-device-scale-factor=1", f"--screenshot={png}", url],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    return png


