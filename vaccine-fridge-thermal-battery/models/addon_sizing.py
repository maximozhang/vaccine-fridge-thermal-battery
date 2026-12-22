"""
Sizing for the add-on design: smart plug-in controller + fan-gated cold cassette(s) inside the cabinet,
charged by the host fridge's own evaporator. ALL host parameters are ASSUMPTIONS (tbm_model.py).
Run from project root: python "vaccine-fridge-thermal-battery/models/addon_sizing.py"
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tbm_model as tm  # noqa: E402

KG_PER_CASSETTE = 6.0                                   # water per cassette (6 x 1 L or one 6 L moulding)
KWH_PER_CASSETTE = KG_PER_CASSETTE * tm.L_ICE * 0.85 / 3.6e6
FAN_W, FAN_DUTY = 0.6, 0.6                              # 60 mm 5 V fan; fraction of outage time running
CTRL_W = 0.15                                           # MCU + probes + display asleep/logging average during outage
BATT_WH = 2 * 3.6 * 3.5 * 0.8                           # 2 x 18650 (3.5 Ah), 80% usable

print(f"One cassette: {KG_PER_CASSETTE:.0f} kg water = {KWH_PER_CASSETTE:.3f} kWh_th usable")
print(f"Battery: {BATT_WH:.0f} Wh usable; outage draw {FAN_W*FAN_DUTY + CTRL_W:.2f} W "
      f"-> {BATT_WH/(FAN_W*FAN_DUTY + CTRL_W):.0f} h of fan + logging\n")
print(f"{'host':20s} {'amb':>4s} {'load W':>7s} {'h/cassette':>10s} {'cassettes 24h':>13s} {'cassettes 72h':>13s} "
      f"{'spare W':>7s} {'recharge 1 cas.':>15s} {'fan L/s needed':>14s}")
for hk, h in tm.HOSTS.items():
    for Ta in (25, 32, 43):
        load = tm.mean_load(h, Ta) + FAN_W * FAN_DUTY          # fan heat lands in the cabinet
        hrs = KWH_PER_CASSETTE * 1000 / load
        spare = h["Q_comp"] * max(0.5, 1 - 0.01 * (Ta - 32)) - tm.mean_load(h, Ta)
        rech = KWH_PER_CASSETTE * 1000 / spare if spare > 0 else float("inf")
        mcp = load / (0.8 * 5.0)                               # eps 0.8, 5 K cabinet-to-ice approach
        print(f"{hk[:20]:20s} {Ta:4d} {load:7.1f} {hrs:10.1f} {24/hrs:13.1f} {72/hrs:13.1f} "
              f"{spare:7.0f} {rech:13.0f} h {mcp/1.2/1.005:12.1f}")

print("\nFreeze guard: ice can subcool toward the evaporator (-10 to -15 C) while the fridge runs normally.")
for Tp in (-12, -6, -2, 0):
    for flow in (1.0, 0.25):
        # outlet temperature with effectiveness rising as flow drops (NTU method, UA_hx = 6 W/K assumed)
        import math
        mcp = 9.6 * flow                                       # W/K at full and quarter fan speed
        eps = 1 - math.exp(-6.0 / mcp)
        Tout = 6.0 - eps * (6.0 - Tp)
        print(f"  ice {Tp:+3d} C, fan {int(flow*100):3d}% -> outlet {Tout:+5.1f} C "
              f"{'-> controller stops fan' if Tout < 2 else ''}")
print("Fan off = no cold delivered (fail-warm, with alarm). Pulsed fan + diffuser mixes outlet air before it reaches product.")
