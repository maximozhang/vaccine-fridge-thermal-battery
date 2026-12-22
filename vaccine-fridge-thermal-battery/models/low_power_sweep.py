"""
Battery-free outage mode: how much airflow and how much stored electrical energy does the add-on need?

Reuses addon_sim.sim() unchanged, through its `overrides` hook.
ALL parameters are ASSUMPTIONS; weather and outages are SYNTHETIC. Model results, not measurements.

Questions:
  Q1  Where does outage energy go in the current design (controller standby vs fan)?
  Q2  How does performance change as discharge airflow per cassette is cut (slow fan, piezo fan, natural draft)?
  Q3  What fan energy does each airflow level imply under fan affinity laws, with and without a motor floor?
  Q4  With a low-power controller, what is the worst-outage energy budget per architecture, and which
      storage (supercapacitor class) could hold it?

Run from project root:  python "vaccine-fridge-thermal-battery/models/low_power_sweep.py"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import addon_sim as A  # noqa: E402

CASES = [("H1_domestic_upright", 2, "Domestic, 2 cas"),
         ("H2_vaccine_chest", 1, "Chest, 1 cas"),
         ("H2_vaccine_chest", 3, "Chest, 3 cas")]
SCNS = [("S1_daily_shedding", "daily 12 h"), ("S2_72h_outage", "72 h"), ("S3_random_weak_grid", "random")]
MCP0, FAN0 = A.CAS["mcp_dis"], A.CAS["fan_W"]      # 12 W/K and 0.6 W per cassette (baseline fan)
BIG_BATT = 1e6                                      # Wh: never runs out, so we measure demand, not supply


def run(hk, nc, scn, **ov):
    """Run one case with unlimited stored energy; return stats plus outage fan-hours, switching events and
    the largest energy drawn during any single outage (Wh) at the overridden powers."""
    ov = dict(ov)
    ov.setdefault("batt_Wh", BIG_BATT)
    tr = []
    s = A.sim(hk, nc, scn, "hot_zone_43peak", "addon", trace=tr, overrides=ov)
    step_h = tr[1]["t_h"] - tr[0]["t_h"]
    fan_h, switches, worst_draw, cur_draw, prev_fan = 0.0, 0, 0.0, 0.0, False
    idle = ov.get("idle_W", A.CTRL["idle_W"])
    pfan = ov.get("fan_W", FAN0) * nc
    for r in tr:
        if not r["grid"]:
            cur_draw += (idle + (pfan if r["fan"] else 0.0)) * step_h
            if r["fan"]:
                fan_h += step_h
            if r["fan"] != prev_fan:
                switches += 1
            worst_draw = max(worst_draw, cur_draw)
        else:
            cur_draw = 0.0
        prev_fan = r["fan"]
    s.update(fan_h=fan_h, switches=switches, worst_Wh=worst_draw)
    return s


def fan_power(f, floor_W=0.0, n=3.0):
    """Per-cassette fan power at flow fraction f of the baseline (affinity law P ~ f^n), with a motor floor."""
    return max(FAN0 * f ** n, floor_W) if f > 0 else 0.0


def main():
    print(__doc__.split("Questions:")[0].strip(), "\n")

    # ---------------- Q1: baseline outage energy split
    print("Q1. Baseline design (0.6 W fan, 12 W/K per cassette, controller standby 0.15 W assumed)")
    print(f"  {'case':16s} {'scenario':10s} {'vial in%':>8s} {'fan h':>6s} {'worst outage Wh':>15s} "
          f"{'of which ctrl':>13s} {'of which fan':>12s}")
    for hk, nc, lab in CASES:
        for scn, sl in SCNS:
            s = run(hk, nc, scn)
            s_c = run(hk, nc, scn, fan_W=0.0)          # same control path, fan energy zeroed
            print(f"  {lab:16s} {sl:10s} {s['in_vial']:8.1f} {s['fan_h']:6.1f} {s['worst_Wh']:15.1f} "
                  f"{s_c['worst_Wh']:13.1f} {s['worst_Wh'] - s_c['worst_Wh']:12.1f}")
    print("  Note: battery in the shipped design is 20 Wh per cassette. 'fan h' = fan-on hours in outages (7 days).\n")

    # ---------------- Q2: airflow sweep
    print("Q2. Discharge airflow per cassette swept down from the baseline (fan power not yet applied)")
    print(f"  {'case':16s} {'W/K/cas':>7s} {'L/s':>5s} {'scenario':10s} {'vial in%':>8s} {'min out':>7s} "
          f"{'lockout min':>11s} {'fan h':>6s} {'switches':>8s}")
    flows = [12.0, 8.0, 6.0, 4.0, 3.0, 2.0, 1.0]
    q2 = {}
    for hk, nc, lab in CASES:
        for mcp in flows:
            for scn, sl in SCNS:
                s = run(hk, nc, scn, mcp_dis=mcp)
                q2[(lab, mcp, scn)] = s
                mo = f"{s['min_out']:7.1f}" if s["min_out"] < 90 else "    n/a"
                print(f"  {lab:16s} {mcp:7.1f} {mcp / 1.2:5.1f} {sl:10s} {s['in_vial']:8.1f} {mo} "
                      f"{s['lock_min']:11.0f} {s['fan_h']:6.1f} {s['switches']:8d}")
        print()

    # ---------------- Q2b: does more bypass fix the freeze lockout at low flow?
    print("Q2b. Low flow with more bypass (mixing) to keep outlet air above +2 C")
    for hk, nc, lab in CASES:
        for mcp in (4.0, 3.0, 2.0):
            for bp in (0.35, 0.5, 0.65):
                s = run(hk, nc, "S2_72h_outage", mcp_dis=mcp, bypass=bp)
                s1 = run(hk, nc, "S1_daily_shedding", mcp_dis=mcp, bypass=bp)
                mo = f"{s['min_out']:5.1f}" if s["min_out"] < 90 else "  n/a"
                print(f"  {lab:16s} {mcp:4.1f} W/K bypass {bp:.2f}: 72 h vial in {s['in_vial']:5.1f}%, "
                      f"daily {s1['in_vial']:5.1f}%, min outlet {mo} C, lockout {s['lock_min']:5.0f} min")
    print()

    # ---------------- Q3: fan energy per airflow level
    print("Q3. Worst single-outage FAN energy per architecture (72 h outage case; controller excluded)")
    print("    Affinity law P = 0.6 W x f^3 per cassette; 'floor' = assumed minimum real motor power.")
    print(f"  {'case':16s} {'W/K/cas':>7s} {'f':>5s} {'P ideal mW':>10s} {'Wh ideal':>8s} "
          f"{'Wh floor 30 mW':>14s} {'Wh floor 80 mW':>14s}")
    for hk, nc, lab in CASES:
        for mcp in flows:
            f = mcp / MCP0
            s = q2[(lab, mcp, "S2_72h_outage")]
            e_ideal = s["fan_h"] * nc * fan_power(f)
            e30 = s["fan_h"] * nc * fan_power(f, 0.030)
            e80 = s["fan_h"] * nc * fan_power(f, 0.080)
            print(f"  {lab:16s} {mcp:7.1f} {f:5.2f} {fan_power(f) * 1000:10.1f} {e_ideal:8.2f} {e30:14.2f} {e80:14.2f}")
        print()

    # ---------------- Q4: whole outage budgets per architecture
    print("Q4. Worst single-outage ELECTRICAL budget (controller + air mover), 72 h outage, hot climate")
    archs = [
        ("Today: 0.6 W fan, 150 mW ctrl", 12.0, 0.6, 0.150, 0.0),
        ("Same fan, 5 mW low-power ctrl", 12.0, 0.6, 0.005, 0.0),
        ("Half-speed fan, 5 mW ctrl", 6.0, fan_power(0.5, 0.030), 0.005, 0.0),
        ("Third-speed fan, 5 mW ctrl", 4.0, fan_power(1 / 3, 0.030), 0.005, 0.0),
        ("Natural draft + latching damper", 3.0, 0.0, 0.005, 1.0),
        ("Natural draft, larger duct", 4.0, 0.0, 0.005, 1.0),
    ]
    print(f"  {'architecture':34s} {'case':16s} {'72 h vial in%':>13s} {'daily vial in%':>14s} "
          f"{'min out':>7s} {'worst Wh':>8s}")
    rows = []
    for name, mcp, pf, idle, j_act in archs:
        for hk, nc, lab in CASES:
            s = run(hk, nc, "S2_72h_outage", mcp_dis=mcp, fan_W=pf, idle_W=idle)
            s1 = run(hk, nc, "S1_daily_shedding", mcp_dis=mcp, fan_W=pf, idle_W=idle)
            act_Wh = j_act * s["switches"] * nc / 3600.0      # damper: energy only when it moves
            wh = s["worst_Wh"] + act_Wh
            mo = f"{s['min_out']:7.1f}" if s["min_out"] < 90 else "    n/a"
            rows.append((name, lab, s["in_vial"], s1["in_vial"], wh))
            print(f"  {name:34s} {lab:16s} {s['in_vial']:13.1f} {s1['in_vial']:14.1f} {mo} {wh:8.2f}")
        print()

    # Storage sizing for those budgets. Supercapacitor usable energy between Vmax and Vmin:
    #   E = 0.5 C (Vmax^2 - Vmin^2). For a 2.7 V cell discharged to 0.9 V (boost converter), 89% of
    #   0.5 C Vmax^2 is usable; converter efficiency assumed 85%. Cell-level specific energy assumed
    #   4-6 Wh/kg for EDLC (ASSUMPTION; replace with datasheet values from the storage research).
    print("Storage check (ASSUMED: EDLC ~5 Wh/kg cell-level, 89% usable to 0.9 V, 85% converter efficiency)")
    for name, lab, v72, vday, wh in rows:
        if lab != "Chest, 1 cas" and lab != "Domestic, 2 cas":
            continue
        need = wh / 0.89 / 0.85
        print(f"  {name:34s} {lab:16s}: needs {wh:6.2f} Wh delivered -> {need:6.2f} Wh rated "
              f"-> about {need / 5.0 * 1000:6.0f} g of EDLC cells")


if __name__ == "__main__":
    main()
