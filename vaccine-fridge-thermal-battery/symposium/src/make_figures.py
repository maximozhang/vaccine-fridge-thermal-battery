"""
Symposium figures for the add-on design (smart controller + fan-switched cold cassette).

Charts are drawn from live runs of ../../models/addon_sim.py (and tbm_model.py for fig01).
All inputs are ASSUMPTIONS; weather and outages are SYNTHETIC; costs are estimates except UNICEF rows.
Output: ../figures/figNN_*.svg and .png (1920 x 1080).
Run from the project root:
  python "vaccine-fridge-thermal-battery/symposium/src/make_figures.py" [name-filter ...]
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from figkit import (SVG, Plot, OUT, W, H, INK, INK2, MUTED, GRID, AXIS, BLUE, ORANGE, AQUA, EXIST, BAND, OFF,  # noqa: E402
                    NOTE, fig01_pivot, to_png, outage_blocks, tm)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(HERE)), "models"))
import addon_sim as asim  # noqa: E402

H1, H2 = "H1_domestic_upright", "H2_vaccine_chest"
SIMNOTE = "Model result (addon_sim.py). Assumed fridge parameters; synthetic weather and outages. Not measured performance."


def run(host, n, scn, mode="addon", climate="hot_zone_43peak", **kw):
    tr = []
    st = asim.sim(host, n, scn, climate, mode, trace=tr, **kw)
    return st, tr


def strip(s, p, xs, vals, y, h, color, label):
    """On/off state strip under a plot (fan, compressor...)."""
    s.text(p.x0 - 14, y + h - 3, label, 17, INK2, 600, "end")
    s.rect(p.x0, y, p.x1 - p.x0, h, "#f1f0ec")
    start = None
    for x, v in zip(xs + [xs[-1]], vals + [False]):
        if v and start is None:
            start = x
        if not v and start is not None:
            s.rect(p.X(start), y, max(p.X(x) - p.X(start), 1.5), h, color)
            start = None


# ----------------------------------------------------------------------------- data figures
def fig02_outage():
    _, t0 = run(H2, 3, "S2_72h_outage", "alone")
    st, t1 = run(H2, 3, "S2_72h_outage")
    xs = [r["t_h"] for r in t1]
    s = SVG("A 72-hour outage: three cassettes keep a chest fridge in range",
            "Chest fridge (H2) + controller + 3 cold cassettes, daily ambient 26–43 °C. Vial-probe temperature shown.", SIMNOTE)
    p = Plot(s, 200, 215, 1780, 660, (0, 168), (0, 40))
    out = outage_blocks(t1)
    for a, b in out:
        p.xband(a, b)
    p.yband(2, 8)
    p.ygrid([0, 2, 8, 20, 30, 40], lambda v: f"{v:g} °C", "Vaccine (vial-probe) temperature")
    p.series(xs, [r["Tv"] for r in t0], ORANGE, 3)
    p.series(xs, [r["Tv"] for r in t1], BLUE, 3.4)
    a, b = out[0]
    ex = next(r["t_h"] for r in t0 if r["t_h"] > a and r["Tv"] > 8) - a
    s.text(p.X((a + b) / 2), 247, f"Grid off for {b - a:.0f} h", 21, INK2, 600, "middle")
    s.text(p.X(2), p.Y(8) - 8, "Safe range +2 to +8 °C", 18, "#4d6b45", 600)
    s.text(p.X(3), p.Y(33), f"Fridge alone: out of range {ex:.1f} h after", 21, ORANGE, 650)
    s.text(p.X(3), p.Y(30.3), f"power loss, peaks {max(r['Tv'] for r in t0):.0f} °C", 21, ORANGE, 650)
    s.text(p.X(3), p.Y(20), "With add-on: 100% in range,", 21, BLUE, 700)
    s.text(p.X(3), p.Y(17.3), f"lowest {st['min_vial']:.1f} °C, no freezing", 21, BLUE, 700)
    q = Plot(s, 200, 730, 1780, 860, (0, 168), (0, 100))
    for a2, b2 in out:
        q.xband(a2, b2)
    q.ygrid([0, 50, 100], lambda v: f"{v:g}%", "Ice remaining in the cassettes")
    q.series(xs, [100 * r["soc"] for r in t1], BLUE, 3)
    s.text(q.X(b) + 10, q.Y(st["soc_min"] * 100) + 6, f"{st['soc_min']*100:.0f}% left", 19, INK2, 600)
    strip(s, q, xs, [bool(r["fan"]) for r in t1], 895, 22, BLUE, "Discharge fan")
    q.y1 = 917
    q.xaxis(list(range(0, 169, 24)), lambda v: f"{v:g} h")
    s.save("fig02_outage_72h")


def fig03_scenarios():
    scns = [("S1_daily_shedding", "Daily 12 h\nload-shedding"), ("S2_72h_outage", "One 72 h\noutage"),
            ("S3_random_weak_grid", "Random weak\ngrid (~40% off)")]
    cfgs = [(H1, 2, "Domestic fridge (H1) + 2 cassettes"), (H2, 1, "Chest fridge (H2) + 1 cassette"),
            (H2, 3, "Chest fridge (H2) + 3 cassettes")]
    s = SVG("Time in the +2 to +8 °C range, fridge alone vs with the add-on",
            "Percent of a 7-day simulation (vial probe); daily ambient 26–43 °C", SIMNOTE)
    for k, (hk, n, title) in enumerate(cfgs):
        x0 = 150 + k * 590
        p = Plot(s, x0, 260, x0 + 480, 800, (0, 3), (0, 100))
        p.ygrid([0, 25, 50, 75, 100], lambda v: f"{v:g}%" if k == 0 else "")
        s.text(x0, 226, title, 23, INK, 700)
        for i, (scn, lab) in enumerate(scns):
            for j, (mode, col) in enumerate((("alone", ORANGE), ("addon", BLUE))):
                v = asim.sim(hk, n, scn, "hot_zone_43peak", mode)["in_vial"]
                bw = 56
                bx = p.X(i + 0.5) - bw - 1 + j * (bw + 2)
                s.rect(bx, p.Y(v), bw, p.Y(0) - p.Y(v), col, rx=4)
                s.text(bx + bw / 2, p.Y(v) - 10, f"{v:.0f}", 18, INK, 600, "middle")
            for m, row in enumerate(lab.split("\n")):
                s.text(p.X(i + 0.5), 838 + m * 25, row, 18, INK2, 400, "middle")
        s.line(x0, 800, x0 + 480, 800, AXIS, 1.6)
    lx = 150
    for c, l in ((ORANGE, "Fridge alone (own thermostat)"), (BLUE, "With controller + cassettes")):
        s.rect(lx, 935, 22, 14, c, rx=3)
        s.text(lx + 32, 949, l, 20, INK)
        lx += 420
    s.text(1000, 949, "A 72 h outage on a leaky domestic fridge needs more than 2 cassettes (see sizing).", 19, INK2)
    s.save("fig03_time_in_range")


def fig04_iteration():
    st_p, tp = run(H2, 3, "S2_72h_outage", "plate")
    st_a, ta = run(H2, 3, "S2_72h_outage", "addon")
    xs = [r["t_h"] for r in ta]
    s = SVG("Design iteration: why both heat paths are switched by fans",
            "Same 3 cassettes on a chest fridge, 72 h outage. Rejected: ice bolted to the cold plate. Chosen: fan-switched charging.",
            SIMNOTE)
    p = Plot(s, 200, 215, 1780, 540, (0, 168), (-12, 8))
    for a, b in outage_blocks(ta):
        p.xband(a, b)
    p.ygrid([-12, -8, -4, 0, 4, 8], lambda v: f"{v:g} °C", "Ice temperature inside the cassettes")
    p.series(xs, [r["Ts"] for r in tp], ORANGE, 3)
    p.series(xs, [r["Ts"] for r in ta], BLUE, 3.4)
    s.text(p.X(4), p.Y(min(r["Ts"] for r in tp)) + 28, f"Plate-contact: ice subcools to {min(r['Ts'] for r in tp):.0f} °C",
           20, ORANGE, 650)
    s.text(p.X(4), p.Y(-2) - 12, "Fan-switched: controller stops charging at −2 °C", 20, BLUE, 700)
    q = Plot(s, 200, 620, 1780, 920, (0, 168), (0, 10))
    for a, b in outage_blocks(ta):
        q.xband(a, b)
    q.yband(2, 8)
    q.ygrid([0, 2, 4, 6, 8, 10], lambda v: f"{v:g} °C", "Fridge air temperature")
    q.series(xs, [r["Tc"] for r in tp], ORANGE, 2.6)
    q.series(xs, [r["Tc"] for r in ta], BLUE, 3)
    q.xaxis(list(range(0, 169, 24)), lambda v: f"{v:g} h")
    s.text(q.X(100), q.Y(1.2), f"Plate-contact: air below +2 °C for {st_p['freeze_air_min']:.0f} min (uncontrolled cold)",
           20, ORANGE, 650)
    s.text(q.X(100), q.Y(9.2), f"Fan-switched: air below +2 °C for {st_a['freeze_air_min']:.0f} min", 20, BLUE, 700)
    s.save("fig04_design_iteration")


def fig05_lockout():
    c = asim.CAS
    s = SVG("The freeze-safety rule: pulse the fan at full speed, never slow",
            "Air leaving one cassette at +6 °C cabinet air, with a 35% bypass. Slow air gets colder, not warmer.",
            "Model result (heat-exchanger effectiveness model, assumed UA 6 W/K). The controller blocks the fan whenever the outlet probe reads below +2 °C.")
    p = Plot(s, 200, 220, 1500, 900, (-12, 1), (-12, 6))
    p.yband(2, 6, BAND)
    p.ygrid([-12, -8, -4, 0, 2, 4, 6], lambda v: f"{v:g} °C", "Air temperature leaving the cassette")
    p.xaxis(list(range(-12, 2, 2)), lambda v: f"{v:g} °C", "Ice temperature")
    p.xband(-2, 1, "#eef4fb")
    for frac, col, lab in ((1.0, BLUE, "Full-speed pulse"), (0.25, ORANGE, "Fan at 25% speed")):
        xs = [x / 10 for x in range(-120, 11)]
        ys = []
        for Tp in xs:
            mcp = c["mcp_dis"] * frac
            mhx = mcp * (1 - c["bypass"])
            eps = 1 - math.exp(-c["UA_hx"] / mhx)
            ys.append((1 - c["bypass"]) * (6 - eps * (6 - Tp)) + c["bypass"] * 6)
        p.series(xs, ys, col, 3.4)
        s.text(p.X(-11.6), p.Y(ys[4]) - 14, lab, 21, col, 700)
    s.line(p.X(-12), p.Y(2), p.X(1), p.Y(2), INK2, 2, dash="6 6")
    s.text(p.X(-11.8), p.Y(2) - 10, "Lockout: fan blocked below +2 °C", 19, INK2, 650)
    s.text(p.X(-1.9), p.Y(-11), "Ice kept ≥ −2 °C", 19, BLUE, 700)
    s.text(p.X(-1.9), p.Y(-10.2), "by charge control", 17, INK2)
    s.lines(1560, 300, ["Three layers of protection:", "1. Charging stops at −2 °C ice", "2. Bypass mixes cabinet air in",
                        "3. Outlet probe blocks the fan", "", "Every failure is fail-warm:", "fan, battery or controller",
                        "loss means no cold delivered,", "never freezing."], 21, INK, 500, 1.5)
    s.save("fig05_freeze_lockout")


def fig06_sizing():
    s = SVG("How many cassettes? Hours of backup from a full kit",
            "Hours until the vial probe passes +8 °C in a long outage, daily ambient 26–43 °C (2 battery cells per cassette)", SIMNOTE)
    cfg = [(H1, "Domestic fridge (H1, leakier)"), (H2, "Chest vaccine fridge (H2)")]
    p = Plot(s, 520, 230, 1700, 860, (0, 80), (0, 1))
    for t in range(0, 81, 12):
        x = p.X(t)
        s.line(x, 230, x, 860, GRID, 1.2)
        s.text(x, 895, f"{t} h", 19, MUTED, 400, "middle")
    s.line(p.X(24), 220, p.X(24), 870, INK2, 1.6, dash="5 6")
    s.line(p.X(72), 220, p.X(72), 870, INK2, 1.6, dash="5 6")
    s.text(p.X(24), 212, "1 day", 18, INK2, 600, "middle")
    s.text(p.X(72), 212, "3 days", 18, INK2, 600, "middle")
    row = 0
    for hk, nm in cfg:
        s.text(80, 280 + row * 100 - 10, nm, 22, INK, 700)
        for n in (1, 2, 3):
            hrs = asim.hours_of_cold(hk, n)
            y = 260 + row * 100 + n * 70 - 30
            s.text(495, y + 30, f"{n} cassette{'s' if n > 1 else ''}", 20, INK2, 500, "end")
            v = min(hrs, 80)
            s.rect(p.X(0), y + 8, p.X(v) - p.X(0), 36, BLUE if hk == H2 else AQUA, rx=4)
            txt = "> 72 h" if hrs == float("inf") or hrs > 79 else f"{hrs:.0f} h"
            s.text(p.X(v) + 12, y + 33, txt, 20, INK, 650)
            if hk == H1 and n == 1:
                s.text(p.X(v) + 80, y + 33, "power-limited: one 0.6 W fan can't carry 39 W at 43 °C", 18, INK2)
        row += 2.4
    s.save("fig06_kit_sizing")


def fig07_cost():
    rows = [("Controller only", 40, 100, BLUE, "kit"), ("Controller + 1 cassette", 61, 183, BLUE, "kit"),
            ("Controller + 2 cassettes", 88, 269, BLUE, "kit"), ("Controller + 3 cassettes", 116, 356, BLUE, "kit"),
            ("Long-range cold box 15–25 L (manual)", 96, 128, EXIST, "UNICEF 2026"),
            ("Freeze-preventive cold box 15–25 L", 205, 239, EXIST, "UNICEF 2026"),
            ("LFP battery + inverter (24 h)", 481, 1282, ORANGE, "model"),
            ("New PQS mains vaccine fridge 30–120 L", 768, 2657, EXIST, "UNICEF 2025–26"),
            ("New solar direct-drive fridge", 2725, 4829, EXIST, "UNICEF 2026")]
    s = SVG("Price: the add-on vs the alternatives",
            "Installed range for the kit (estimate); UNICEF FCA unit prices exclude installation. Log scale.",
            "Kit prices: addon-design.md BOM + logistics and margin (estimates, not quotes). UNICEF: supply price data 2025–26. Battery: cost_model.py.")
    lo, hi = math.log10(30), math.log10(6000)
    X = lambda v: 820 + (math.log10(v) - lo) / (hi - lo) * 960
    for t in (30, 100, 300, 1000, 3000):
        s.line(X(t), 200, X(t), 900, GRID, 1.2)
        s.text(X(t), 935, f"${t:,}", 19, MUTED, 400, "middle")
    s.line(X(150), 195, X(150), 905, INK2, 2, dash="6 6")
    s.text(X(150), 186, "$150 target", 19, INK, 650, "middle")
    for i, (lab, a, b, col, src) in enumerate(rows):
        y = 215 + i * 76
        s.text(790, y + 30, lab, 21, INK, 600 if col == BLUE else 450, "end")
        s.text(790, y + 54, src, 16, MUTED, 400, "end")
        s.rect(X(a), y + 12, X(b) - X(a), 30, col, rx=5)
        s.text(X(b) + 12, y + 34, f"${a:,}–{b:,}", 19, INK, 600)
    s.save("fig07_cost_benchmark")


def fig08_cycle():
    _, t1 = run(H1, 2, "S1_daily_shedding")
    lo, hi = 30, 78
    f = [r for r in t1 if lo <= r["t_h"] <= hi]
    xs = [r["t_h"] for r in f]
    s = SVG("How it works, hour by hour", "Domestic fridge (H1) + controller + 2 cassettes, daily 12 h load-shedding, 26–43 °C", SIMNOTE)
    p = Plot(s, 230, 210, 1780, 560, (lo, hi), (0, 10))
    for a, b in outage_blocks(t1):
        if b > lo and a < hi:
            p.xband(max(a, lo), min(b, hi))
    p.yband(2, 8)
    p.ygrid([0, 2, 4, 6, 8, 10], lambda v: f"{v:g} °C", "Vial probe (blue) and air (grey)")
    p.series(xs, [r["Tc"] for r in f], EXIST, 1.8)
    p.series(xs, [r["Tv"] for r in f], BLUE, 3.4)
    q = Plot(s, 230, 610, 1780, 760, (lo, hi), (-4, 4))
    for a, b in outage_blocks(t1):
        if b > lo and a < hi:
            q.xband(max(a, lo), min(b, hi))
    q.ygrid([-4, -2, 0, 2, 4], lambda v: f"{v:g} °C", "Ice core temperature")
    q.series(xs, [r["Ts"] for r in f], AQUA, 3)
    strip(s, p, xs, [bool(r["comp"]) for r in f], 800, 20, EXIST, "Compressor")
    strip(s, p, xs, [bool(r["chg"]) for r in f], 830, 20, AQUA, "Charge fan")
    strip(s, p, xs, [bool(r["fan"]) for r in f], 860, 20, BLUE, "Discharge fan")
    q.y1 = 880
    q.xaxis(list(range(lo, hi + 1, 6)), lambda v: f"{(v % 24):02.0f}:00")
    marks = [(31.5, 9.3, "1", "Grid on: controller holds 5 °C;", "charge fan refreezes ice"),
             (42.3, 9.3, "2", "18:00 power cut:", "compressor off, battery on"),
             (51.0, 9.3, "3", "Discharge fan pulses,", "vial held 4.5–6.5 °C"),
             (55.0, 0.9, "4", "06:00 power back:", "3 min delay, then recharge")]
    for x, y, n, l1, l2 in marks:
        s.badge(p.X(x), p.Y(y), n)
        s.text(p.X(x) + 30, p.Y(y) - 2, l1, 18, INK, 650)
        s.text(p.X(x) + 30, p.Y(y) + 22, l2, 18, INK2)
    s.text(1780, 985, "Shaded = grid off. Ice stays at 0 °C while melting, and never below −2 °C.", 18, INK2, 600, "end")
    s.save("fig08_operating_cycle")


def fig09_keynumbers():
    s = SVG("Add-on design point", "Smart controller + fan-switched cold cassettes on an ordinary fridge",
            "Model results, design targets and cost estimates (addon-design.md, addon_sim.py). Not measured performance.")
    tiles = [("≈ $120", "controller + 1 cassette", "≈ $180 with 2 cassettes (estimate)"),
             ("0.47 kWh_th", "per cassette: 6 kg of water", "frozen by the fridge's own compressor"),
             ("37 h / 72 h+", "backup with 2 cassettes", "domestic / chest fridge at 26–43 °C"),
             ("0 min", "below +2 °C in every run", "three-layer freeze protection, fail-warm"),
             ("0.6 W", "fan power to deliver cold", "battery: 2 cells per cassette"),
             ("4 probes", "vial · air · ice · outlet", "control, logging, alarms, app")]
    for i, (big, l1, l2) in enumerate(tiles):
        cx, cy = 80 + (i % 3) * 600, 210 + (i // 3) * 380
        s.rect(cx, cy, 560, 330, "#ffffff", 14, GRID, 1.5)
        s.rect(cx, cy, 8, 330, BLUE, 0)
        s.text(cx + 44, cy + 150, big, 64, INK, 750)
        s.text(cx + 44, cy + 212, l1, 25, INK, 600)
        s.text(cx + 44, cy + 250, l2, 21, INK2)
    s.save("fig09_design_point")


# ----------------------------------------------------------------------------- diagrams
def node(s, x, y, w, h, title, lines, edge=BLUE, fill="#ffffff", tsize=23):
    s.rect(x, y, w, h, fill, 12, edge, 2.5)
    s.text(x + 22, y + 40, title, tsize, INK, 750)
    s.lines(x + 22, y + 76, lines, 18, INK2, 400, 1.4)


def fig10_architecture():
    s = SVG("System architecture", "What connects to what, and which heat path each fan switches",
            "Design concept (addon-design.md). Power values are design targets; heat flows from addon_sim.py assumptions.")
    node(s, 80, 210, 300, 170, "Wall socket", ["grid power, when present", "brownouts and outages"], EXIST, "#f6f5f1")
    node(s, 470, 190, 520, 330, "Smart controller", ["ESP32 MCU · 16 A relay", "mains-voltage sensing", "2 Li-ion cells per cassette",
                                                     "display · buzzer · 60-day log", "Bluetooth / Wi-Fi app", "(future: grid / microgrid link)"])
    node(s, 1080, 210, 360, 170, "Fridge compressor", ["switched by the relay", "the fridge's own cooling"], EXIST, "#f6f5f1")
    node(s, 1080, 470, 360, 170, "Cold plate (evaporator)", ["about −12 °C while running", "existing part of the fridge"], EXIST, "#f6f5f1")
    node(s, 1080, 730, 360, 230, "Cold cassette (×1–3)", ["6 kg water, finned, insulated", "charge fan ↔ cold plate", "discharge fan → cabinet",
                                                          "bypass + diffuser"], AQUA, "#eef7f2")
    node(s, 1530, 600, 330, 230, "Fridge cabinet", ["vaccines +2 to +8 °C", "P1 vial probe (glycol)", "P2 air probe"], EXIST, "#f6f5f1")
    node(s, 470, 610, 520, 330, "Control logic", ["cool first: hold vial at 5 °C", "charge only with spare capacity", "stop charging at −2 °C ice",
                                                   "outage: pulse fan, lockout < +2 °C", "restart delay · voltage cut-off", "pre-charge before predicted cuts"],
         INK, "#f6f5f1")
    s.arrow(380, 295, 462, 295, INK2, 4, 16)
    s.arrow(990, 295, 1072, 295, INK2, 4, 16)
    s.text(1000, 280, "on / off", 16, INK2)
    s.arrow(1260, 380, 1260, 462, INK2, 3, 14)
    s.arrow(1230, 640, 1230, 722, AQUA, 5, 18)
    s.text(1240, 690, "charge loop (fan on)", 17, "#137a55", 650)
    s.arrow(1440, 845, 1522, 760, BLUE, 5, 18)
    s.text(1452, 860, "cold air (fan on)", 17, BLUE, 650)
    s.arrow(730, 520, 730, 602, INK2, 3, 14)
    s.line(990, 820, 1072, 820, INK2, 2, dash="5 5")
    s.text(996, 808, "P3 · P4", 15, INK2)
    s.text(1140, 990, "Fans off: the ice is insulated from everything (cassette UA ≈ 0.25 W/K).", 19, INK2, 600)
    s.save("fig10_architecture")


def fig11_states():
    s = SVG("Firmware: five operating states", "The controller's state machine. Safety rules sit above every state.",
            "Firmware design (addon-design.md §5). Set-points are design targets to be tuned on the bench.")
    st = [(120, 230, "1  Cool", ["grid on", "compressor holds vial", "probe at 5 °C (3.5–6.5)"], EXIST),
          (620, 230, "2  Charge", ["grid on, spare capacity", "charge fan on until", "ice core reaches −2 °C"], AQUA),
          (1120, 230, "3  Pre-charge", ["4–6 h before a predicted", "cut: top up every cassette", "(learned or entered timetable)"], AQUA),
          (370, 600, "4  Outage", ["grid off, battery on", "fan pulses when vial > 6 °C", "stops below 4.5 °C"], BLUE),
          (870, 600, "5  Recover", ["grid back: wait 3 min,", "check voltage, cool first,", "then recharge"], EXIST)]
    for x, y, t, ls, c in st:
        node(s, x, y, 420, 210, t, ls, c)
    s.arrow(540, 335, 612, 335, INK2, 3, 14)
    s.arrow(1040, 335, 1112, 335, INK2, 3, 14)
    s.arrow(330, 440, 450, 592, INK2, 3, 14)
    s.arrow(790, 705, 862, 705, INK2, 3, 14)
    s.arrow(1080, 592, 1160, 448, INK2, 3, 14)
    s.rect(1360, 560, 480, 400, "#fff6f1", 12, ORANGE, 2.5)
    s.text(1385, 605, "Always-on safety rules", 23, INK, 750)
    s.lines(1385, 650, ["• Air never below +2.5 °C: compressor off", "• Outlet below +2 °C: fan blocked", "• Vial above +6 °C: charging paused",
                        "• Minimum on 2 min, off 5 min", "• Voltage outside 180–260 V: off", "• Any fault: fail warm + alarm",
                        "• Relay normally closed: fridge's", "  own thermostat as fallback"], 19, INK, 450, 1.55)
    s.save("fig11_firmware_states")


def fig12_comparison():
    cols = ["Add-on kit\n(this work)", "Li-ion battery\n+ inverter", "Diesel / petrol\ngenerator", "New prequalified\nfridge (ILR/SDD)",
            "Cold box +\nice packs"]
    rows = [("Cost (installed / unit)", ["≈ $120–180 (est.)", "$481–1,282", "genset + fuel\n$3–22/day", "$768–4,829\n(UNICEF FCA)", "$96–239\n(UNICEF)"]),
            ("Fixes daily temperature\ncontrol of an old fridge", ["Yes (vial-probe\ncontrol)", "No", "No", "Replaces it", "No"]),
            ("Electricity during\nthe outage", ["< 1 W (fan +\nlogger)", "all of it + 6–12 W\ninverter standby", "fuel instead", "PV (SDD) or\nice-lining", "none"]),
            ("Staff action needed", ["none", "none", "start, refuel", "none", "move vaccines,\ncondition packs"]),
            ("Freeze protection", ["3 layers, fail-warm\n(to be proven)", "none added", "none added", "prequalified", "freeze-preventive\nmodels only"]),
            ("Logs + alarms", ["built in", "no", "no", "often (EMS)", "separate logger"]),
            ("Maturity", ["concept + model", "commercial", "commercial", "WHO-prequalified", "routine practice"])]
    s = SVG("Where the add-on is better, and where it is not", "Options for keeping vaccines in an existing clinic fridge safe through outages",
            "Add-on cost: estimate. Other costs: UNICEF price data and cost_model.py. Qualitative rows are engineering judgement pending verification.")
    x0, cw, lw, y0, rh = 80, 286, 330, 185, 104
    s.rect(x0 + lw, y0 - 6, cw, 100 + rh * len(rows) + 6, "#eef4fb", 12, BLUE, 3)
    for j, c in enumerate(cols):
        for m, t in enumerate(c.split("\n")):
            s.text(x0 + lw + j * cw + cw / 2, y0 + 38 + m * 29, t, 21, BLUE if j == 0 else INK, 750, "middle")
    for i, (lab, cells) in enumerate(rows):
        y = y0 + 100 + i * rh
        s.line(x0, y, x0 + lw + cw * 5, y, GRID, 1.5)
        for m, t in enumerate(lab.split("\n")):
            s.text(x0, y + 40 + m * 26, t, 19, INK, 650)
        for j, c in enumerate(cells):
            parts = c.split("\n")
            for m, t in enumerate(parts):
                s.text(x0 + lw + j * cw + cw / 2, y + 46 + m * 25 - (len(parts) - 1) * 12, t, 18, INK if j == 0 else INK2,
                       650 if j == 0 else 400, "middle")
    s.save("fig12_comparison_matrix")


def fig13_validation():
    stages = [("0", "Model", "done", ["fridge + controller + cassette", "simulation; 3 scenarios,", "2 fridge types, 2 climates"],
               ["Is there a safe design", "point worth building?", "Yes: 2 cassettes, 0 min < 2 °C"]),
              ("1", "Bench prototype", "2–3 weeks, ≈ $60 parts", ["ESP32 + relay + 4 probes;", "cooler-box cassette, 2 fans;", "an old domestic fridge"],
               ["Pass: ice refreezes ≤ 14 h;", "outlet never < +2 °C;", "24 h cut held at 2–8 °C"]),
              ("2", "Climate tests", "2–3 months", ["25, 32, 43 °C rooms; 24 h and", "72 h cuts; door openings;", "3 fridge models; n ≥ 3 runs"],
               ["Pass: 100% in range (vial);", "no vial < +2 °C;", "commissioning test agrees"]),
              ("3", "Field pilot", "6 months, 5–10 clinics", ["paired: add-on vs control", "fridge; app logs; outage", "and staff-time records"],
               ["Pass: excursion-minutes", "≥ 90% lower than control;", "zero freeze alarms"])]
    s = SVG("Proof plan: how we will show it works", "Each stage has a pre-set pass rule. Failing a stage stops or reshapes the design.",
            "Pass thresholds are proposed targets. Costs and durations are planning estimates.")
    for i, (n, name, when, what, rule) in enumerate(stages):
        x = 80 + i * 450
        s.rect(x, 200, 410, 640, "#ffffff", 14, BLUE if i == 0 else GRID, 3 if i == 0 else 1.5)
        s.badge(x + 44, 250, n, BLUE if i == 0 else INK)
        s.text(x + 78, 260, name, 27, INK, 750)
        s.text(x + 30, 310, when, 20, BLUE if i == 0 else INK2, 650)
        s.text(x + 30, 370, "What we do", 19, MUTED, 650)
        s.lines(x + 30, 405, what, 20, INK, 400, 1.45)
        s.text(x + 30, 570, "Decision rule", 19, MUTED, 650)
        s.lines(x + 30, 605, rule, 20, INK, 600, 1.45)
        if i < 3:
            s.arrow(x + 414, 520, x + 446, 520, INK2, 3, 12)
    s.rect(80, 875, 1760, 120, "#f6f5f1", 12)
    s.text(110, 918, "Kill criteria", 22, INK, 750)
    s.text(110, 956, "Stop if a real fridge can't refreeze one cassette within a day of normal grid hours, or if any vial", 20, INK2)
    s.text(110, 984, "reads below +2 °C with all three freeze-protection layers working.", 20, INK2)
    s.save("fig13_validation_plan")


def fig14_rig():
    s = SVG("Bench prototype: parts and sensors", "Stage 1 build on an old domestic fridge, about $60 of parts",
            "Proposed test design. Extra thermocouples (T) check what the lumped model can't: cold spots near the outlet.")
    s.rect(80, 190, 1100, 790, "#f6f5f1", 16, GRID, 1.5)
    s.text(110, 232, "Heated room or climate chamber: 25 / 32 / 43 °C", 22, INK2, 650)
    s.rect(330, 300, 500, 640, "#ffffff", 10, EXIST, 4)
    s.rect(350, 320, 460, 90, "#e8eef3", 6, "#c9d3dc", 2)
    s.text(580, 372, "fridge cold plate (ice box)", 17, INK2, 600, "middle")
    s.rect(380, 440, 400, 130, "#eef7f2", 10, AQUA, 3)
    s.text(580, 500, "cooler-box cassette, 6 L water", 18, INK, 650, "middle")
    s.text(580, 528, "charge fan (top) · discharge fan (front)", 15, INK2, 400, "middle")
    s.rect(345, 425, 470, 6, "#9aa3ad")
    s.rect(345, 620, 470, 6, "#9aa3ad")
    s.rect(345, 780, 470, 6, "#9aa3ad")
    for k in range(3):
        s.rect(380 + k * 130, 650, 100, 110, "#bcd6f2" if k != 1 else "#f3cdb4", 6)
    s.rect(940, 360, 200, 150, "#ffffff", 10, BLUE, 3)
    s.text(1040, 425, "controller", 19, INK, 700, "middle")
    s.text(1040, 452, "ESP32 + relay", 15, INK2, 400, "middle")
    s.text(1040, 474, "+ battery bank", 15, INK2, 400, "middle")
    s.line(940, 435, 830, 435, INK, 2, dash="5 5")
    s.line(1040, 510, 1040, 600, INK, 2)
    s.rect(990, 600, 100, 50, "#2c3238", 6)
    s.text(1040, 632, "mains", 15, "#ffffff", 600, "middle")
    probes = [("P1", 760, 720, "vial probe (glycol), controls"), ("P2", 520, 600, "cabinet air"), ("P3", 560, 470, "ice core"),
              ("P4", 760, 560, "cassette outlet (lockout)")]
    tcs = [("T1", 180, 300, "room ambient"), ("T2", 700, 590, "vial 5 cm from outlet"), ("T3", 420, 900, "vial on floor"),
           ("T4", 600, 340, "cold-plate surface")]
    for n, x, y, _ in probes:
        s.circle(x, y, 18, BLUE, "#ffffff", 3)
        s.text(x, y + 6, n, 14, "#ffffff", 750, "middle")
    for n, x, y, _ in tcs:
        s.circle(x, y, 18, ORANGE, "#ffffff", 3)
        s.text(x, y + 6, n, 14, "#ffffff", 750, "middle")
    s.text(1240, 230, "Controller probes", 22, INK, 750)
    for i, (n, _, _, d) in enumerate(probes):
        y = 275 + i * 36
        s.circle(1258, y - 7, 14, BLUE)
        s.text(1258, y - 2, n, 11, "#ffffff", 750, "middle")
        s.text(1285, y, d, 19, INK2)
    s.text(1240, 445, "Independent check thermocouples", 22, INK, 750)
    for i, (n, _, _, d) in enumerate(tcs):
        y = 490 + i * 36
        s.circle(1258, y - 7, 14, ORANGE)
        s.text(1258, y - 2, n, 11, "#ffffff", 750, "middle")
        s.text(1285, y, d, 19, INK2)
    s.text(1240, 680, "Protocol", 22, INK, 750)
    s.lines(1240, 720, ["1  Commissioning test: heat leak + compressor", "2  Freeze the cassette; log refreeze time",
                        "3  Mains off on a timer: 12, 24, 72 h", "4  Door openings: 8 per day, 30 s",
                        "5  Repeat at 25 / 32 / 43 °C, n ≥ 3", "6  Compare to addon_sim.py"], 19, INK2, 400, 1.55)
    s.save("fig14_bench_prototype")


def fig15_impact():
    s = SVG("How we will quantify impact", "From a measured device result to health, energy and cost outcomes",
            "Formulas are the measurement framework; inputs come from the pilot. Diesel CO2 factor ≈ 2.68 kg/L is a standard combustion value [VERIFY].")
    cols = [("Device", BLUE, ["Excursion-minutes outside", "2–8 °C per fridge-month", "(add-on vs control)", "", "Freeze events; hours", "of cold per outage"],
             ["App logs (1-min) +", "independent logger"]),
            ("Product protected", INK, ["Doses protected / yr =", "doses stocked × cuts/yr", "× P(discard | excursion)", "", "Value = doses × price", "per dose"],
             ["Stock records; UNICEF", "price data [VERIFY]"]),
            ("Service continuity", INK, ["Immunisation sessions", "not cancelled / yr", "", "People served with", "safe cold storage"],
             ["EPI session register;", "catchment data"]),
            ("Energy & cost", INK, ["Fuel avoided (L/yr)", "CO2 = L × 2.68 kg/L", "", "$ per dose protected", "= annual cost ÷ doses"],
             ["kWh meter, fuel log,", "invoices"])]
    for i, (name, col, rows, src) in enumerate(cols):
        x = 80 + i * 450
        s.rect(x, 200, 410, 520, "#ffffff", 14, col if i == 0 else GRID, 3 if i == 0 else 1.5)
        s.text(x + 30, 252, name, 27, INK, 750)
        s.lines(x + 30, 315, rows, 21, INK2, 400, 1.5)
        s.line(x + 30, 570, x + 380, 570, GRID, 1.5)
        s.text(x + 30, 606, "Data source", 19, MUTED, 650)
        s.lines(x + 30, 640, src, 20, INK, 500, 1.4)
        if i < 3:
            s.arrow(x + 414, 460, x + 446, 460, INK2, 3, 12)
    s.rect(80, 760, 1760, 230, "#f6f5f1", 12)
    s.text(110, 805, "Primary endpoint (pilot)", 22, INK, 750)
    s.text(110, 840, "Excursion-minutes per fridge-month, add-on vs paired control fridge, same clinic and outage record.", 20, INK2)
    s.text(110, 885, "Secondary endpoints", 22, INK, 750)
    s.text(110, 920, "Freeze events · hours of cold per outage · kWh_e per month · kit cost and failures · staff time ·", 20, INK2)
    s.text(110, 950, "share of fridges the commissioning test accepts.", 20, INK2)
    s.save("fig15_impact_framework")


def fig16_microgrid():
    # illustrative flexibility numbers from the model's assumptions
    cop = tm.carnot_cop(tm.HOSTS[H1]["T_evap"], 32, tm.MODULE["dT_cond"], tm.HOSTS[H1]["eta"])
    kwh_e = asim.CAS["kg"] * tm.L_ICE / 3.6e6 / cop
    s = SVG("Future: from one fridge to a renewable thermal microgrid",
            "The controller is built to join a network later. Every cassette is a small, schedulable thermal battery.",
            f"Future concept, not part of the current design. Illustrative: 1 cassette ≈ {kwh_e:.2f} kWh_e of shiftable compressor energy (COP {cop:.1f} assumed).")
    stages = [("1", "Stand-alone kit", "now", ["controller + cassettes", "on one fridge", "local control, app logs"], BLUE),
              ("2", "Connected fleet", "next", ["kits report temperature,", "ice level, alarms to a", "dashboard (GSM / LoRa / Wi-Fi)"], BLUE),
              ("3", "Solar-aligned charging", "with mini-grids", ["mini-grid signals 'charge now'", "at midday solar surplus;", "kits refreeze then, coast at night"], AQUA),
              ("4", "Community microgrid", "future project", ["solar + shared ice hub", "charges swappable cassettes;", "fleet dispatched as one battery"], AQUA)]
    for i, (n, t, when, ls, c) in enumerate(stages):
        x = 80 + i * 450
        s.rect(x, 200, 410, 360, "#ffffff", 14, c, 2.5)
        s.badge(x + 44, 250, n, c)
        s.text(x + 78, 260, t, 24, INK, 750)
        s.text(x + 30, 310, when, 19, MUTED, 650)
        s.lines(x + 30, 360, ls, 20, INK2, 400, 1.5)
        if i < 3:
            s.arrow(x + 414, 380, x + 446, 380, INK2, 3, 12)
    s.rect(80, 600, 860, 380, "#f6f5f1", 12)
    s.text(110, 645, "Interface the controller already plans for", 22, INK, 750)
    s.lines(110, 690, ["Reports: vial temp · ice level (kWh_th) · hours of cold left", "              · flexible load now (W) · earliest/latest charge time",
                       "Accepts: 'charge now' / 'defer N min' / price or carbon signal", "Rule: local safety always wins; a request can never",
                       "              push a vial outside +2 to +8 °C", "Transport: MQTT over GSM, LoRaWAN or Wi-Fi (to be chosen)"], 19, INK2, 400, 1.6)
    s.rect(980, 600, 860, 380, "#eef7f2", 12)
    s.text(1010, 645, "Why it matters at scale (illustrative)", 22, INK, 750)
    n = 1000
    s.lines(1010, 690, [f"{n:,} kits × 2 cassettes ≈ {n*2*kwh_e/1000:.1f} MWh_e/day of cooling", "energy that can move to solar hours",
                        f"{n:,} compressors ≈ 50–90 kW of switchable load", "for a mini-grid operator",
                        "Ice is cheaper per kWh than batteries for this job:", "$25–63 per extra day vs $238–617 (cost_model.py)"], 19, INK2, 400, 1.6)
    s.save("fig16_microgrid_roadmap")


FIGS = [fig01_pivot, fig02_outage, fig03_scenarios, fig04_iteration, fig05_lockout, fig06_sizing, fig07_cost, fig08_cycle,
        fig09_keynumbers, fig10_architecture, fig11_states, fig12_comparison, fig13_validation, fig14_rig, fig15_impact,
        fig16_microgrid]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:]
    for f in FIGS:
        if only and not any(o in f.__name__ for o in only):
            continue
        f()
    for name in sorted(os.listdir(OUT)):
        if name.endswith(".svg") and (not only or any(o in name for o in only)):
            to_png(os.path.join(OUT, name))
            print("wrote", name[:-4] + ".png")
