"""
Failure-injection comparison: System A (battery-powered fan cassette, today's baseline design) vs
System B (chimney cassette + latching flap + 5 mW controller on lithium-ion capacitors, with a wax backup).

Each failure is injected for the whole run. Outcomes are reported for the 72 h outage (S2) and for daily
12 h load shedding (S1), in the hot climate (26-43 C daily) and, for freeze-type failures, a cool room
(13-23 C daily).

ALL parameters are ASSUMPTIONS; weather and outages are SYNTHETIC. These are model results, not
measurements. The cabinet is one well-mixed air node and the vials one lagged node, so the model cannot
see stratification (a cold plume falling onto the vials); see failure-modes-and-technoanalysis.md.

Run from project root:  python vaccine-fridge-thermal-battery/models/failure_modes.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import addon_sim as A  # noqa: E402

OUT_START, OUT_END = 56.0, 128.0
HOT, COOL = "hot_zone_43peak", "cool_mean18"
CASES = [("H2_vaccine_chest", 3, "Chest x3"), ("H2_vaccine_chest", 1, "Chest x1"),
         ("H1_domestic_upright", 2, "Domestic x2")]

# System definitions (ASSUMPTIONS, see low-power-outage-mode.md)
F_B = 4.0 / A.CAS["mcp_dis"]                       # chimney draft: 4 W/K per cassette at 5 K drive
SYS = {
    "A": dict(),                                    # baseline: 0.6 W fan, 150 mW controller, 2 x 18650 NMC/cas
    "B": dict(fan_W=0.0, idle_W=0.005, mcp_dis=4.0, UA_hx=A.CAS["UA_hx"] * F_B ** 0.5,
              draft=True, wax=True),               # store set per case below (2 x 220 F LIC = 0.58 Wh)
}


def store(sysk, n, frac=1.0):
    return (20.0 * n if sysk == "A" else 0.58) * frac


# (label, {system: overrides or None if not applicable})
FAILS = [
    ("Nominal", {"A": {}, "B": {}}),
    ("Discharge path stuck shut (fan seized / flap frozen)", {"A": dict(stuck_closed=True),
                                                             "B": dict(stuck_closed=True)}),
    ("Controller dead in the outage", {"A": dict(dead_ctrl=True), "B": dict(dead_ctrl=True)}),
    ("Energy store dead (0 Wh)", {"A": dict(batt_frac=0.0), "B": dict(batt_frac=0.0)}),
    ("Store aged (A: NMC 65%; B: LIC 80%)", {"A": dict(batt_frac=0.65), "B": dict(batt_frac=0.80)}),
    ("Store badly aged (A: NMC 40%; B: LIC 50%)", {"A": dict(batt_frac=0.40), "B": dict(batt_frac=0.50)}),
    ("Airflow halved (blocked inlet, frost, worn fan)", {"A": dict(flow_mult=0.5), "B": dict(flow_mult=0.5)}),
    ("Vial probe reads 2 K cold (opens late)", {"A": dict(probe_bias=-2.0), "B": dict(probe_bias=-2.0)}),
    ("Vial probe reads 2 K warm (opens early)", {"A": dict(probe_bias=2.0), "B": dict(probe_bias=2.0)}),
    ("Outlet probe failed (no freeze lockout)", {"A": dict(lockout=False), "B": dict(lockout=False)}),
    ("Discharge path stuck open", {"A": None, "B": dict(stuck_open=True)}),
    ("No mixing at outlet (B bypass 0)", {"A": None, "B": dict(bypass=0.0)}),
    ("Charge path failed (cassette never freezes)", {"A": dict(no_charge=True, E0_frac=1.0),
                                                      "B": dict(no_charge=True, E0_frac=1.0)}),
    ("Compressor relay welded on", {"A": dict(relay_on=True), "B": dict(relay_on=True)}),
]


def run(sysk, hk, nc, fail, scn, clim):
    ov = dict(SYS[sysk])
    fail = dict(fail)
    frac = fail.pop("batt_frac", 1.0)
    ov.update(fail)
    ov["batt_Wh"] = max(store(sysk, nc, frac), 1e-6)
    tr = []
    days = 6 if scn == "S2_72h_outage" else 7
    s = A.sim(hk, nc, scn, clim, "addon", days=days, trace=tr, overrides=ov)
    hold = None
    if scn == "S2_72h_outage":
        hold = OUT_END - OUT_START
        for r in tr:
            if OUT_START <= r["t_h"] < OUT_END and r["Tv"] > 8:
                hold = r["t_h"] - OUT_START
                break
    return s, hold


def fmt_h(h):
    return "  >=72" if h >= 72 else f"{h:6.0f}"


def main():
    print(__doc__.split("ALL parameters")[0].strip(), "\n")
    print("Columns: S2 = 72 h outage, hot. hold = hours until vial first > +8 C (cap 72).")
    print("         warm = vial minutes > +8 C over the run; frz = vial minutes < +2 C; air<2 = cabinet air minutes < +2 C.")
    print("         S1 in% = vial time in range, 7 days of daily 12 h shedding, hot. Cool S1 frz = vial minutes < +2 C, cool room.\n")
    rows = []
    for hk, nc, lab in CASES:
        print(f"=== {lab} ===")
        print(f"  {'failure':52s} {'sys':3s} {'hold':>6s} {'warm':>6s} {'frz':>5s} {'air<2':>6s} {'minV':>5s} "
              f"{'S1 in%':>7s} {'coolS1 frz':>10s} {'coolS1 air<2':>12s}")
        for name, per in FAILS:
            for sk in ("A", "B"):
                f = per.get(sk)
                if f is None:
                    continue
                s2, hold = run(sk, hk, nc, f, "S2_72h_outage", HOT)
                s1, _ = run(sk, hk, nc, f, "S1_daily_shedding", HOT)
                c1, _ = run(sk, hk, nc, f, "S1_daily_shedding", COOL)
                rows.append((lab, name, sk, hold, s2, s1, c1))
                print(f"  {name[:52]:52s} {sk:3s} {fmt_h(hold)} {s2['warm_min']:6.0f} {s2['freeze_vial_min']:5.0f} "
                      f"{s2['freeze_air_min']:6.0f} {s2['min_vial']:5.1f} {s1['in_vial']:7.1f} "
                      f"{c1['freeze_vial_min']:10.0f} {c1['freeze_air_min']:12.0f}")
        print()

    # Sensitivity of System B to the two least certain inputs: draft strength and outlet mixing
    print("System B sensitivity (chest x3 and chest x1, nominal, hot): draft W/K per cassette at 5 K x bypass")
    for hk, nc, lab in CASES[:2]:
        for mcp in (2.0, 3.0, 4.0, 6.0):
            for byp in (0.0, 0.35):
                f = mcp / A.CAS["mcp_dis"]
                ov = dict(SYS["B"], mcp_dis=mcp, UA_hx=A.CAS["UA_hx"] * f ** 0.5, bypass=byp,
                          batt_Wh=store("B", nc))
                tr = []
                s = A.sim(hk, nc, "S2_72h_outage", HOT, "addon", days=6, trace=tr, overrides=ov)
                hold = 72.0
                for r in tr:
                    if OUT_START <= r["t_h"] < OUT_END and r["Tv"] > 8:
                        hold = r["t_h"] - OUT_START
                        break
                mo = f"{s['min_out']:5.1f}" if s["min_out"] < 90 else "  n/a"
                print(f"  {lab:9s} draft {mcp:3.0f} W/K bypass {byp:4.2f}: hold {fmt_h(hold)} h, "
                      f"lockout {s['lock_min']:6.0f} min, min outlet {mo} C, vial frz {s['freeze_vial_min']:4.0f} min")
    print()

    # Store energy margin: outage energy needed until holdover ends (store unlimited) vs installed store
    print("Energy margin in the 72 h outage (nominal, hot): energy drawn until holdover ends vs installed")
    for hk, nc, lab in CASES:
        for sk in ("A", "B"):
            ov = dict(SYS[sk], batt_Wh=1e6)
            tr = []
            A.sim(hk, nc, "S2_72h_outage", HOT, "addon", days=6, trace=tr, overrides=ov)
            out = [r for r in tr if OUT_START <= r["t_h"] < OUT_END]
            end = next((r["t_h"] for r in out if r["Tv"] > 8), OUT_END)
            b0 = out[0]["batt"]
            used = b0 - min(r["batt"] for r in out if r["t_h"] <= end)
            inst = store(sk, nc)
            print(f"  {lab:12s} {sk}: holdover {fmt_h(end - OUT_START)} h with unlimited store, needs {used:6.2f} Wh, "
                  f"installed {inst:6.2f} Wh, margin x{inst / used:4.2f} "
                  f"(store-limited once capacity < {min(used / inst, 9.99) * 100:4.0f}% of rated)")

if __name__ == "__main__":
    main()
