"""
Time-stepped simulation of the add-on: smart controller + fan-switched cold cassette(s) charged by the
host fridge's own compressor. Also simulates the rejected "plate-contact" cassette for comparison.

ALL parameters are ASSUMPTIONS; weather and outages are SYNTHETIC (reuses tbm_model.py profiles).
Run from project root:  python "vaccine-fridge-thermal-battery/models/addon_sim.py"
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tbm_model as tm  # noqa: E402

tm.CLIMATES["cool_mean18"] = (18.0, 5.0)        # cool-room safety case (13-23 C daily)
HOUR, DAY = 3600.0, 86400.0

CAS = dict(
    kg=6.0,            # water per cassette
    UA_leak=0.25,      # W/K cabinet <-> ice through the cassette insulation (fans off)
    UA_charge=4.0,     # W/K ice <-> evaporator plate via the shroud air loop (charge fan on)
    UA_contact=3.0,    # W/K plate-contact variant (always connected)
    UA_plate_air=2.4,  # W/K evaporator plate <-> cabinet air (plate-contact variant, compressor off)
    T_ev_on=-12.0,     # evaporator plate temperature while the compressor runs
    mcp_dis=12.0,      # W/K discharge airflow per cassette at full fan (~10 L/s)
    UA_hx=6.0,         # W/K air <-> ice fins
    bypass=0.35,       # fraction of discharge air that bypasses the ice (mixing)
    fan_W=0.6,         # W per fan
    T_stop=-2.0,       # controller stops charging at this ice core temperature
    charge_cap=0.7,    # max fraction of compressor capacity diverted to charging
)
CTRL = dict(set_hi=6.0, set_lo=4.0, air_min=2.5, fan_on=6.0, fan_off=4.5, outlet_min=2.0,
            min_on=120, min_off=300, restart=180, tau_vial=1800.0, batt_Wh=20.0, idle_W=0.15,
            soc_recharge=0.92, precharge_h=6.0,
            # Failure-injection and variant hooks (defaults reproduce the baseline design exactly).
            probe_bias=0.0,      # K added to the vial reading the controller sees (P1 drift)
            lockout=True,        # outlet freeze lockout active (False = P4 failed)
            dead_ctrl=False,     # controller/firmware dead: no electrically commanded discharge
            stuck_closed=False,  # discharge path cannot open (fan seized / flap frozen shut)
            stuck_open=False,    # discharge path open all the time, mains or not (flap jammed open)
            no_charge=False,     # charge path failed (charge fan / collar)
            relay_on=False,      # compressor relay welded closed: compressor runs whenever mains is on
            wax=False,           # passive wax actuator in parallel: opens above wax_open, closes below wax_close
            wax_open=7.0, wax_close=5.0,
            draft=False,         # natural draft: airflow scales as sqrt((Tc - Ts)/draft_dT)
            draft_dT=5.0,
            flow_mult=1.0,       # discharge airflow multiplier (blocked inlet, frosted fins, worn fan)
            E0_frac=0.0)         # initial cassette state: 0 = frozen at 0 C, 1 = fully melted


def sim(host_key="H1_domestic_upright", n_cas=2, scn="S1_daily_shedding", climate="hot_zone_43peak",
        mode="addon", days=7, dt=60.0, precharge=True, trace=None, overrides=None):
    """mode: 'addon' (fan-switched cassette + controller), 'plate' (plate-contact cassette + controller),
             'alone' (fridge on its own thermostat, no add-on)."""
    h = dict(tm.HOSTS[host_key])
    c = dict(CAS)
    k = dict(CTRL)
    if overrides:
        for key, v in overrides.items():
            (c if key in c else k if key in k else h)[key] = v
    grid = tm.grid_schedule(scn)
    has_cas = mode in ("addon", "plate") and n_cas > 0
    m = c["kg"] * n_cas
    Lm = m * tm.L_ICE if has_cas else 1.0

    Tc, Tv = 4.5, 4.5
    E = k["E0_frac"] * Lm         # cassette enthalpy above fully-frozen-at-0C (J); <0 = subcooled
    comp, comp_t = False, 0.0     # compressor state and time in state
    fan, chg = False, False
    if "batt_Wh" not in (overrides or {}):
        k["batt_Wh"] = 20.0 * max(1, n_cas)             # 2 x 18650 cells per cassette
    batt = k["batt_Wh"] * 3600.0
    last_grid, restart_until = True, 0.0
    st = dict(in_vial=0, in_air=0, min_air=99, min_vial=99, max_vial=-99, min_out=99, lock_min=0,
              host_Wh=0.0, fan_Wh=0.0, soc_min=1.0, freeze_air_min=0, warm_min=0, soc_at_outage=[],
              freeze_vial_min=0)
    wax_open = False
    n = int(days * DAY / dt)

    def Tcas(E):
        if E < 0:
            return E / (m * tm.CP_ICE)
        if E <= Lm:
            return 0.0
        return (E - Lm) / (m * tm.CP_WATER)

    for i in range(n):
        t = i * dt
        Ta = tm.ambient(t, climate)
        g = grid(t)
        Ts = Tcas(E) if has_cas else 0.0
        soc = 1 - min(max(E, 0), Lm) / Lm if has_cas else 0.0
        if g and not last_grid:
            restart_until = t + (k["restart"] if mode != "alone" else 0)
        if not g and last_grid:
            st["soc_at_outage"].append(soc)
        last_grid = g

        # ---- predicted outage (pre-charge): known daily schedule stands in for the learned one
        h_day = (t / HOUR) % 24
        pre = precharge and scn == "S1_daily_shedding" and (18 - k["precharge_h"]) <= h_day < 18

        # ---- compressor control
        want = comp
        if not g or t < restart_until:
            want = False
        elif mode == "alone":
            if Tc > tm.T_SET_ON:
                want = True
            elif Tc < tm.T_SET_OFF:
                want = False
        else:
            need_cool = Tv > k["set_hi"] or (comp and Tv > k["set_lo"])
            need_chg = has_cas and mode == "addon" and Ts > c["T_stop"] and \
                (soc < k["soc_recharge"] or pre or chg) and Tv < k["set_hi"] and \
                not k["no_charge"]                                               # cooling has priority
            if mode == "plate":
                need_chg = False            # plate variant charges whenever the compressor runs anyway
            want = (need_cool or need_chg) and Tc > k["air_min"]
            chg = need_chg and want
        if want != comp:
            limit = k["min_on"] if comp else k["min_off"]
            if comp_t >= limit or not g or mode == "alone":
                comp, comp_t = want, 0.0
        comp_t += dt
        if k["relay_on"] and g and mode != "alone":
            comp = True
        if not g:
            comp = False
        chg = chg and comp and mode == "addon"

        Qcomp = h["Q_comp"] * max(0.5, 1 - 0.01 * (Ta - 32)) if comp else 0.0
        Q_charge = Q_plate_off = 0.0
        if has_cas and mode == "addon" and chg:
            Q_charge = min(max(c["UA_charge"] * n_cas * (Ts - c["T_ev_on"]), 0), c["charge_cap"] * Qcomp)
        if has_cas and mode == "plate":
            if comp:
                Q_charge = min(max(c["UA_contact"] * n_cas * (Ts - c["T_ev_on"]), 0), c["charge_cap"] * Qcomp)
            else:
                ua = 1 / (1 / (c["UA_contact"] * n_cas) + 1 / c["UA_plate_air"])
                Q_plate_off = ua * (Tc - Ts)
        Q_comp_cab = Qcomp - Q_charge

        # ---- discharge path (battery powered fan, or flap, during outages)
        Q_dis, P_fan, Tout = 0.0, 0.0, None
        electric = has_cas and not g and batt > 0 and not k["dead_ctrl"] and not k["stuck_closed"] \
            and not k["stuck_open"]
        if electric:
            if Tv + k["probe_bias"] > k["fan_on"]:
                fan = True
            elif Tv + k["probe_bias"] < k["fan_off"]:
                fan = False
        else:
            fan = False
        if has_cas and k["wax"] and not k["stuck_closed"]:
            if Tc > k["wax_open"]:
                wax_open = True
            elif Tc < k["wax_close"]:
                wax_open = False
        path_open = has_cas and (fan or k["stuck_open"] or (wax_open and k["wax"] and not k["stuck_closed"]))
        if path_open:
            mcp = c["mcp_dis"] * n_cas * k["flow_mult"]
            if k["draft"]:
                mcp *= math.sqrt(max(Tc - Ts, 0.0) / k["draft_dT"])
            if mcp > 1e-9:
                mhx = mcp * (1 - c["bypass"])
                eps = 1 - math.exp(-c["UA_hx"] * n_cas / mhx)
                Tout = (1 - c["bypass"]) * (Tc - eps * (Tc - Ts)) + c["bypass"] * Tc
                if fan and k["lockout"] and Tout < k["outlet_min"]:
                    fan, Tout = False, None          # freeze lockout (only the controller can do this)
                    st["lock_min"] += dt / 60
                    if not (k["stuck_open"] or (wax_open and k["wax"])):
                        mcp = 0.0
                if mcp > 1e-9 and (fan or k["stuck_open"] or (wax_open and k["wax"])):
                    Tout = Tout if Tout is not None else \
                        (1 - c["bypass"]) * (Tc - eps * (Tc - Ts)) + c["bypass"] * Tc
                    Q_dis = mcp * (Tc - Tout)
                    P_fan = c["fan_W"] * n_cas if fan else 0.0
        P_chg_fan = c["fan_W"] * n_cas if chg else 0.0

        # ---- energy balances
        Q_leak = c["UA_leak"] * n_cas * (Tc - Ts) if has_cas else 0.0
        dQc = h["UA"] * (Ta - Tc) + tm.door_load(t, h) - Q_comp_cab - Q_leak - Q_dis - Q_plate_off + P_fan
        Tc += dQc * dt / h["C"]
        if has_cas:
            E += (Q_leak + Q_dis + Q_plate_off - Q_charge + P_chg_fan) * dt
        Tv += (Tc - Tv) * dt / k["tau_vial"]
        if mode != "alone":
            if g:
                batt = min(k["batt_Wh"] * 3600, batt + 5.0 * dt)
            else:
                batt = max(0.0, batt - (k["idle_W"] + P_fan) * dt)

        cop = tm.carnot_cop(h["T_evap"], Ta, tm.MODULE["dT_cond"], h["eta"])
        st["host_Wh"] += Qcomp / cop * dt / 3600
        st["fan_Wh"] += (P_fan + P_chg_fan) * dt / 3600
        st["in_vial"] += 2 <= Tv <= 8
        st["in_air"] += 2 <= Tc <= 8
        st["min_air"] = min(st["min_air"], Tc)
        st["min_vial"] = min(st["min_vial"], Tv)
        st["max_vial"] = max(st["max_vial"], Tv)
        st["freeze_air_min"] += dt / 60 if Tc < 2 else 0
        st["warm_min"] += dt / 60 if Tv > 8 else 0
        st["freeze_vial_min"] += dt / 60 if Tv < 2 else 0
        if Tout is not None:
            st["min_out"] = min(st["min_out"], Tout)
        st["soc_min"] = min(st["soc_min"], soc) if has_cas else 0
        if trace is not None and i % 5 == 0:
            trace.append(dict(t_h=t / HOUR, Ta=Ta, Tc=Tc, Tv=Tv, Ts=Ts, soc=soc, grid=g, comp=comp,
                              fan=fan, chg=chg, Tout=Tout, batt=batt / 3600))
    st["in_vial"] *= 100 / n
    st["in_air"] *= 100 / n
    return st


def hours_of_cold(host_key, n_cas, climate="hot_zone_43peak", mode="addon"):
    """Hours from the start of a long outage (full, conditioned store) until the vial probe exceeds 8 C."""
    tr = []
    sim(host_key, n_cas, "S2_72h_outage", climate, mode, days=10, trace=tr)
    start = 2 * 24 + 8
    for r in tr:
        if r["t_h"] > start and r["Tv"] > 8:
            return r["t_h"] - start
    return float("inf")


if __name__ == "__main__":
    print("Add-on simulation. ASSUMED parameters, SYNTHETIC weather/outages. Not measured performance.\n")
    print(f"{'host':8s} {'n':>2s} {'scenario':22s} {'climate':16s} {'mode':6s} {'vial%in':>7s} {'air%in':>6s} "
          f"{'minAir':>6s} {'minVial':>7s} {'maxVial':>7s} {'minOut':>6s} {'warm min':>8s} {'SOCmin':>6s} "
          f"{'host kWh':>8s} {'fan Wh':>6s}")
    cases = [("H1_domestic_upright", 2), ("H2_vaccine_chest", 1), ("H2_vaccine_chest", 3)]
    for hk, nc in cases:
        for scn in ("S1_daily_shedding", "S2_72h_outage", "S3_random_weak_grid"):
            for mode in ("alone", "addon"):
                s = sim(hk, nc, scn, "hot_zone_43peak", mode)
                mo = f"{s['min_out']:6.1f}" if s["min_out"] < 90 else "   n/a"
                print(f"{hk[:8]:8s} {nc:2d} {scn:22s} {'hot 26-43':16s} {mode:6s} {s['in_vial']:7.1f} "
                      f"{s['in_air']:6.1f} {s['min_air']:6.1f} {s['min_vial']:7.1f} {s['max_vial']:7.1f} {mo} "
                      f"{s['warm_min']:8.0f} {s['soc_min']:6.2f} {s['host_Wh']/1000:8.2f} {s['fan_Wh']:6.0f}")
    print("\nPlate-contact vs fan-switched cassette (does an always-connected cassette overcool?):")
    for hk, nc in (("H1_domestic_upright", 2), ("H2_vaccine_chest", 1), ("H2_vaccine_chest", 3)):
        for clim in ("cool_mean18", "hot_zone_43peak"):
            for scn in ("S1_daily_shedding", "S2_72h_outage"):
                for mode in ("plate", "addon"):
                    tr = []
                    s = sim(hk, nc, scn, clim, mode, trace=tr)
                    tsmin = min(r["Ts"] for r in tr)
                    print(f"  {hk[:8]} n={nc} {clim:15s} {scn:18s} {mode:6s}: min air {s['min_air']:+5.1f} C, "
                          f"min vial {s['min_vial']:+5.1f}, air<2C {s['freeze_air_min']:4.0f} min, "
                          f"coldest ice {tsmin:+5.1f} C, vial in range {s['in_vial']:5.1f}%")
    print("\nHours of cold from a full store (72 h outage, daily 26-43 C):")
    for hk in tm.HOSTS:
        for nc in (1, 2, 3):
            print(f"  {hk:22s} {nc} cassette(s): {hours_of_cold(hk, nc):5.0f} h")
    s1 = sim("H1_domestic_upright", 2, "S1_daily_shedding", precharge=True)
    s0 = sim("H1_domestic_upright", 2, "S1_daily_shedding", precharge=False)
    print("\nPre-charge (H1, 2 cassettes, daily shedding): mean store charge at outage start "
          f"{100*sum(s1['soc_at_outage'])/len(s1['soc_at_outage']):.0f}% with vs "
          f"{100*sum(s0['soc_at_outage'])/len(s0['soc_at_outage']):.0f}% without; "
          f"minutes above +8 C {s1['warm_min']:.0f} vs {s0['warm_min']:.0f}")
