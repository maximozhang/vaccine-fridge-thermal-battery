"""
Holdover and USEFUL outage energy for battery-free architectures (follow-up to low_power_sweep.py).

Fixes two optimistic simplifications in the first sweep:
  1. Energy is counted only until holdover ends (vial probe first exceeds +8 C) or the 72 h outage ends,
     because firmware would stop the fan once the ice core shows the store is spent.
  2. A 'conservative' variant scales the air-to-fin conductance with airflow, UA_hx = 6 W/K x f^0.5
     (laminar-like heat transfer coefficient h ~ v^0.5). The first sweep held UA_hx at 6 W/K.

ALL parameters are ASSUMPTIONS; weather and outages are SYNTHETIC. Model results, not measurements.
Run from project root:  python "vaccine-fridge-thermal-battery/models/low_power_holdover.py"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import addon_sim as A  # noqa: E402

OUT_START, OUT_END = 56.0, 128.0          # S2: 72 h outage from day 2 08:00 (hours)
CASES = [("H1_domestic_upright", 2, "Domestic, 2 cas"),
         ("H2_vaccine_chest", 1, "Chest, 1 cas"),
         ("H2_vaccine_chest", 3, "Chest, 3 cas")]
MCP0, FAN0, UA0 = A.CAS["mcp_dis"], A.CAS["fan_W"], A.CAS["UA_hx"]


def holdover(hk, nc, idle_W, fan_W, **ov):
    """Hours from outage start until the vial first exceeds +8 C (capped at 72 h), and the electrical
    energy (Wh) drawn until then: controller standby + fan."""
    ov = dict(ov, idle_W=idle_W, fan_W=fan_W, batt_Wh=1e6)
    tr = []
    s = A.sim(hk, nc, "S2_72h_outage", "hot_zone_43peak", "addon", days=6, trace=tr, overrides=ov)
    step = tr[1]["t_h"] - tr[0]["t_h"]
    wh, hours, prev = 0.0, OUT_END - OUT_START, False
    switches = 0
    for r in tr:
        if not (OUT_START <= r["t_h"] < OUT_END):
            continue
        if r["Tv"] > 8:
            hours = r["t_h"] - OUT_START
            break
        wh += (idle_W + (fan_W * nc if r["fan"] else 0.0)) * step
        switches += r["fan"] != prev
        prev = r["fan"]
    return hours, wh, s["min_out"], switches


def daily(hk, nc, **ov):
    s = A.sim(hk, nc, "S1_daily_shedding", "hot_zone_43peak", "addon", overrides=dict(ov, batt_Wh=1e6))
    return s["in_vial"]


def main():
    print(__doc__.split("ALL parameters")[0].strip(), "\n")
    ctrl = 0.005   # W, low-power controller in outage mode (ASSUMPTION; see notes)
    archs = []
    for name, f, floor in (("Baseline fan (12 W/K)", 1.0, 0.0),
                           ("Fan at 1/2 speed (6 W/K)", 0.5, 0.030),
                           ("Fan at 1/3 speed (4 W/K)", 1 / 3, 0.030),
                           ("Fan at 1/4 speed (3 W/K)", 0.25, 0.030)):
        archs.append((name, MCP0 * f, max(FAN0 * f ** 3, floor), f))
    for name, mcp in (("Natural draft 2 W/K", 2.0), ("Natural draft 3 W/K", 3.0), ("Natural draft 4 W/K", 4.0)):
        archs.append((name, mcp, 0.0, mcp / MCP0))

    for label, scale in (("A. Optimistic: UA_hx fixed at 6 W/K", False),
                         ("B. Conservative: UA_hx = 6 W/K x f^0.5", True)):
        print(label)
        print(f"  {'architecture':26s} {'case':16s} {'fan mW/cas':>10s} {'holdover h':>10s} "
              f"{'useful Wh':>9s} {'min out C':>9s} {'daily 12 h in%':>14s}")
        for name, mcp, pf, f in archs:
            ua = UA0 * f ** 0.5 if scale else UA0
            for hk, nc, lab in CASES:
                h, wh, mo, sw = holdover(hk, nc, ctrl, pf, mcp_dis=mcp, UA_hx=ua, bypass=0.35)
                d = daily(hk, nc, mcp_dis=mcp, UA_hx=ua, fan_W=pf, idle_W=ctrl, bypass=0.35)
                hs = f"{h:10.0f}" if h < 72 else "     >= 72"
                mos = f"{mo:9.1f}" if mo < 90 else "      n/a"
                print(f"  {name:26s} {lab:16s} {pf * 1000:10.0f} {hs} {wh:9.2f} {mos} {d:14.1f}")
            print()

    print("Controller standby sensitivity (Fan at 1/3 speed, conservative HX, chest 1 cassette)")
    f = 1 / 3
    for idle in (0.150, 0.020, 0.005, 0.001):
        h, wh, _, _ = holdover("H2_vaccine_chest", 1, idle, max(FAN0 * f ** 3, 0.030),
                               mcp_dis=MCP0 * f, UA_hx=UA0 * f ** 0.5)
        print(f"  standby {idle * 1000:5.0f} mW: holdover {min(h, 72):4.0f} h, useful energy {wh:6.2f} Wh")


if __name__ == "__main__":
    main()
