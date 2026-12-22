"""
Thermal Battery Module (TBM) for medical cold-chain resilience: step-by-step model.

Status labels:
  - Every numeric input below is an ASSUMPTION unless its comment says SOURCED.
  - All weather, outage, and solar profiles are SYNTHETIC. Nothing here is
    measured appliance performance.

What it does, in order:
  Step 1  Heat-load budget of the host refrigerator (W_th, kWh_th/day).
  Step 2  Storage sizing for each holdover target (kWh_th, kg, litres).
  Step 3  Heat-transfer feasibility: discharge path (gravity damper vs fan) and
          the charging "temperature squeeze" for in-band PCMs.
  Step 4  Charging: module compressor COP, electric input, recharge time, PV size.
  Step 5  Time-stepped simulation (1-min step, 7 days) of cabinet + module under
          synthetic outage scenarios, with and without the module.
  Step 6  Cost comparison against Li-ion + inverter, small generator, and a new
          solar direct-drive (SDD) refrigerator, as ranges and break-evens.
  Step 7  Sensitivity and falsification checks.

Run from the project root:
  python "vaccine-fridge-thermal-battery/models/tbm_model.py"
Standard library only.
"""

import math
import random

# ---------------------------------------------------------------------------
# Physical constants (SOURCED: standard property values)
# ---------------------------------------------------------------------------
RHO_AIR = 1.2        # kg/m3 near 5 C (approx.)
CP_AIR = 1005.0      # J/kg/K
G = 9.81             # m/s2
L_ICE = 334e3        # J/kg latent heat of fusion of water
CP_ICE = 2100.0      # J/kg/K
CP_WATER = 4186.0    # J/kg/K
K0 = 273.15

# ---------------------------------------------------------------------------
# Storage media (ASSUMPTIONS where noted)
# ---------------------------------------------------------------------------
MEDIA = {
    # Water in standard water packs, frozen to ~-1 C. Cheap, but 0 C is below the
    # 2-8 C band, so discharge must be gated (freeze risk to vaccines).
    "ice": dict(Tm=0.0, L=L_ICE, cp_s=CP_ICE, cp_l=CP_WATER, rho=1.0,   # kg/L
                util=0.85,            # ASSUMPTION usable fraction of latent
                T_evap=-10.0,         # ASSUMPTION module evaporator temperature
                T_stop=-1.0),         # charge cutoff: limit subcooling (freeze safety)
    # Generic +5 C organic PCM (tetradecane-class). Latent heat is a derated
    # ASSUMPTION; verify against a datasheet before any design decision.
    "pcm5": dict(Tm=5.0, L=180e3, cp_s=1800.0, cp_l=2200.0, rho=0.77,
                 util=0.85, T_evap=-3.0, T_stop=3.0),
}

# ---------------------------------------------------------------------------
# Host refrigerators (ALL ASSUMPTIONS: representative, not specific products)
# ---------------------------------------------------------------------------
HOSTS = {
    # H1: domestic upright fridge used for medicines (poorer insulation, front door)
    "H1_domestic_upright": dict(UA=1.0, C=50e3, Q_comp=70.0, eta=0.30, T_evap=-15.0,
                                door_J=8e3, label="Domestic upright ~150 L"),
    # H2: mains-powered purpose-built chest vaccine fridge (better insulation, top lid)
    "H2_vaccine_chest": dict(UA=0.5, C=40e3, Q_comp=60.0, eta=0.33, T_evap=-10.0,
                             door_J=3e3, label="Mains vaccine chest ~100 L"),
}
T_SET_ON, T_SET_OFF = 6.0, 3.0        # host thermostat (C)
DOOR_OPENINGS_PER_DAY = 8             # clinic hours 08-16
T_CAB_NOMINAL = 5.0

# ---------------------------------------------------------------------------
# Thermal battery module (ASSUMPTIONS)
# ---------------------------------------------------------------------------
MODULE = dict(
    UA_shell=0.30,      # W/K: ~80 mm PU, ~0.7 m2, x1.5 for thermal bridges
    UA_closed=0.10,     # W/K: leakage cabinet<->module with damper closed
    h_stack=0.40,       # m: vertical distance between ports (gravity loop)
    Cd=0.6,             # port discharge coefficient
    eps=0.70,           # air-to-store exchanger effectiveness
    T_open=6.5,         # damper opens above this cabinet temperature
    T_close=4.5,        # damper closes below this
    fan_mcp=12.0,       # W/K: fan airflow ~10 L/s (pcm5 variant)
    fan_W=2.5,          # W_e fan power (pcm5 variant)
    Q_charge=100.0,     # W_th nominal charging capacity of module compressor
    eta_comp=0.35,      # fraction of Carnot COP for small DC compressor
    dT_cond=12.0,       # K condenser approach above ambient
)

# Synthetic climates: mean and half-swing of daily ambient (C)
CLIMATES = {"warm_mean32": (32.0, 6.0), "hot_zone_43peak": (36.0, 7.0)}

DAY = 86400.0
HOUR = 3600.0


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def carnot_cop(T_evap_C, T_amb_C, dT_cond, eta):
    Te = T_evap_C + K0
    Tc = T_amb_C + dT_cond + K0
    return eta * Te / (Tc - Te)


def ambient(t, climate):
    mean, swing = CLIMATES[climate]
    h = (t / HOUR) % 24
    return mean + swing * math.sin(2 * math.pi * (h - 9.0) / 24.0)  # peak ~15:00


def door_load(t, host):
    """Door-opening heat as a smeared load during clinic hours 08-16 (W)."""
    h = (t / HOUR) % 24
    if 8 <= h < 16:
        return DOOR_OPENINGS_PER_DAY * host["door_J"] / (8 * HOUR)
    return 0.0


def gravity_Q(Tc, Tp, A_port):
    """Stack-driven flow through two ports in series; returns W_th to the store."""
    dT = Tc - Tp
    if dT <= 0:
        return 0.0, 0.0
    v = MODULE["Cd"] * math.sqrt(2 * G * MODULE["h_stack"] * dT / (Tc + K0))
    mdot = RHO_AIR * (A_port / math.sqrt(2)) * v
    mcp = mdot * CP_AIR
    return MODULE["eps"] * mcp * dT, mcp


def mean_load(host, T_amb):
    return host["UA"] * (T_amb - T_CAB_NOMINAL) + \
        DOOR_OPENINGS_PER_DAY * host["door_J"] / DAY


def hr(title):
    print("\n" + "=" * 78 + "\n" + title + "\n" + "=" * 78)


# ---------------------------------------------------------------------------
# STEP 1: heat-load budget
# ---------------------------------------------------------------------------
def step1():
    hr("STEP 1  Heat-load budget of the host cabinet (cabinet held at 5 C)")
    print(f"{'host':22s} {'T_amb':>6s} {'wall W':>7s} {'door W':>7s} {'total W':>8s} "
          f"{'kWh_th/d':>9s} {'host COP':>8s} {'host kWh_e/d':>12s}")
    for hk, h in HOSTS.items():
        for Ta in (25, 32, 43):
            wall = h["UA"] * (Ta - T_CAB_NOMINAL)
            door = DOOR_OPENINGS_PER_DAY * h["door_J"] / DAY
            tot = wall + door
            cop = carnot_cop(h["T_evap"], Ta, MODULE["dT_cond"], h["eta"])
            print(f"{hk:22s} {Ta:6.0f} {wall:7.1f} {door:7.2f} {tot:8.1f} "
                  f"{tot*24/1000:9.2f} {cop:8.2f} {tot*24/1000/cop:12.2f}")
    print("Note: door load is small next to wall conduction for these assumptions;"
          " restocking warm product and gasket wear are not included.")


# ---------------------------------------------------------------------------
# STEP 2: storage sizing
# ---------------------------------------------------------------------------
def size_store(host, hours, T_amb, medium):
    m = MEDIA[medium]
    load = mean_load(host, T_amb) + MODULE["UA_shell"] * (T_amb - m["Tm"])
    E_J = load * hours * HOUR
    mass = E_J / (m["L"] * m["util"])
    return load, E_J / 3.6e6, mass, mass / m["rho"]


def step2():
    hr("STEP 2  Storage required per holdover target (design ambient constant 43 C, "
       "conservative)")
    print(f"{'host':22s} {'medium':6s} {'hours':>5s} {'load W':>7s} {'kWh_th':>7s} "
          f"{'kg':>6s} {'litres':>7s} {'0.6 L packs':>11s}")
    for hk, h in HOSTS.items():
        for med in MEDIA:
            for hours in (4, 12, 24, 72, 120):
                load, kwh, kg, L = size_store(h, hours, 43.0, med)
                packs = math.ceil(L / 0.6)
                print(f"{hk:22s} {med:6s} {hours:5d} {load:7.1f} {kwh:7.2f} "
                      f"{kg:6.1f} {L:7.1f} {packs:11d}")
    print("Module shell loss (UA_shell x (T_amb - T_melt)) is included in 'load W'.")


# ---------------------------------------------------------------------------
# STEP 3: heat-transfer feasibility
# ---------------------------------------------------------------------------
def step3():
    hr("STEP 3  Heat-transfer feasibility")
    print("3a. Gravity (no-fan) damper loop: port area needed to carry peak load.")
    print(f"{'host':22s} {'medium':6s} {'peak W':>7s} {'dT K':>5s} {'A_port m2':>10s} "
          f"{'equiv. square side mm':>22s}")
    sizing = {}
    for hk, h in HOSTS.items():
        peak = mean_load(h, 43.0) * 1.5   # 1.5x for door bursts and restock
        for med in MEDIA:
            Tp = MEDIA[med]["Tm"]
            Tc = MODULE["T_open"]
            dT = Tc - Tp
            # Find A such that gravity_Q(Tc, Tp, A) = peak
            Q1, _ = gravity_Q(Tc, Tp, 1.0)
            A = peak / Q1 if Q1 > 0 else float("inf")
            sizing[(hk, med)] = A
            print(f"{hk:22s} {med:6s} {peak:7.1f} {dT:5.1f} {A:10.4f} "
                  f"{math.sqrt(A)*1000:22.0f}")
    print("   -> Ice (dT ~6.5 K) closes with practical ports. A +5 C PCM (dT ~1.5 K) "
          "needs very large ports, so the pcm5 variant uses a fan.")

    print("\n3b. Fan loop for pcm5: peak heat the fan loop carries at cabinet 6.5 C "
          "vs 8.0 C")
    for Tc in (6.5, 8.0):
        Q = MODULE["eps"] * MODULE["fan_mcp"] * (Tc - 5.0)
        print(f"   cabinet {Tc:.1f} C -> {Q:5.1f} W_th "
              f"(fan {MODULE['fan_W']:.1f} W_e, also adds that heat to the loop)")

    print("\n3c. Charging squeeze for an in-band PCM charged THROUGH the cabinet air:")
    print("   Charging needs cabinet air < T_melt - dT_charge; discharging needs")
    print("   cabinet air > T_melt + dT_discharge; both must stay inside 2-8 C.")
    for Tm in (3.0, 4.0, 5.0, 6.0):
        room_charge = Tm - 2.0
        room_dis = 8.0 - Tm
        print(f"   T_melt {Tm:.0f} C: charge driving dT <= {room_charge:.0f} K, "
              f"discharge driving dT <= {room_dis:.0f} K")
    print("   -> At most ~3 K each way, at the band edges. Charging through the vaccine "
          "compartment is rejected; the module needs its own evaporator.")
    return sizing


# ---------------------------------------------------------------------------
# STEP 4: charging
# ---------------------------------------------------------------------------
def step4():
    hr("STEP 4  Module charging: COP, electric input, recharge time, PV size")
    print(f"{'medium':6s} {'T_amb':>5s} {'COP':>5s} {'P_e W':>6s} "
          f"{'h to recharge 24h store':>23s} {'h for 72h store':>16s} "
          f"{'kWh_e per 24h of holdover':>26s}")
    h = HOSTS["H2_vaccine_chest"]
    for med, m in MEDIA.items():
        for Ta in (25, 32, 43):
            cop = carnot_cop(m["T_evap"], Ta, MODULE["dT_cond"], MODULE["eta_comp"])
            P = MODULE["Q_charge"] / cop
            _, kwh24, _, _ = size_store(h, 24, Ta, med)
            _, kwh72, _, _ = size_store(h, 72, Ta, med)
            t24 = kwh24 * 1000 / MODULE["Q_charge"]
            t72 = kwh72 * 1000 / MODULE["Q_charge"]
            print(f"{med:6s} {Ta:5.0f} {cop:5.2f} {P:6.0f} {t24:23.1f} {t72:16.1f} "
                  f"{kwh24/cop:26.2f}")
    print("Host H2 shown. Recharge time ignores the slowdown as the ice front thickens "
          "(the simulation applies a crude derate).")
    # PV sizing, solar-only, H2, ice, 32 C
    m = MEDIA["ice"]
    cop = carnot_cop(m["T_evap"], 32, MODULE["dT_cond"], MODULE["eta_comp"])
    _, kwh24, _, _ = size_store(h, 24, 32, "ice")
    e_need = kwh24 / cop
    for psh in (3.5, 5.0, 6.0):
        pv = e_need * 1000 / psh / 0.75       # 0.75 derate: temperature, dust, mismatch
        print(f"PV for solar-only daily recharge (H2, ice, 32 C), {psh} peak-sun-h: "
              f"{pv:5.0f} W_p (kWh_e/day {e_need:.2f}, derate 0.75)")


# ---------------------------------------------------------------------------
# STEP 5: time-stepped simulation
# ---------------------------------------------------------------------------
def grid_schedule(scn, seed=1):
    """Return a function t -> bool (grid available). SYNTHETIC."""
    if scn == "S1_daily_shedding":       # grid off 18:00-06:00 every day
        return lambda t: 6 <= (t / HOUR) % 24 < 18
    if scn == "S2_72h_outage":           # normal grid, then 72 h outage from day 2 08:00
        start, end = 2 * DAY + 8 * HOUR, 5 * DAY + 8 * HOUR
        return lambda t: not (start <= t < end)
    if scn == "S3_random_weak_grid":     # alternating on/off blocks, ~40% off
        rng = random.Random(seed)
        blocks, t = [], 0.0
        on = True
        while t < 8 * DAY:
            dur = rng.uniform(1, 10) * HOUR if not on else rng.uniform(2, 14) * HOUR
            blocks.append((t, t + dur, on))
            t += dur
            on = not on

        def f(tt):
            for a, b, o in blocks:
                if a <= tt < b:
                    return o
            return True
        return f
    if scn == "S4_no_grid_solar_only":
        return lambda t: False
    raise ValueError(scn)


def pv_power(t, P_peak, seed=2):
    """SYNTHETIC PV: half-sine 06-18 h, one cloudy day (35%) on day 3."""
    h = (t / HOUR) % 24
    day = int(t // DAY)
    if not 6 <= h < 18:
        return 0.0
    cloud = 0.35 if day == 3 else 1.0
    return P_peak * math.sin(math.pi * (h - 6) / 12) * cloud * 0.75


def simulate(host_key, medium, scn, climate, with_module=True, store_hours=72,
             A_port=None, pv_peak=0.0, days=7, dt=60.0, overrides=None, trace=None):
    """trace: optional list; every 10 min appends a dict of the state (for figures)."""
    host = dict(HOSTS[host_key])
    mod = dict(MODULE)
    if overrides:
        for k, v in overrides.items():
            if k in host:
                host[k] = v
            if k in mod:
                mod[k] = v
    med = MEDIA[medium]
    grid = grid_schedule(scn)
    solar_only = scn == "S4_no_grid_solar_only"
    if solar_only and pv_peak == 0.0:
        pv_peak = 250.0

    # Size store at the design condition (43 C constant) for store_hours
    _, _, mass, _ = size_store(host, store_hours, 43.0, medium)
    mass *= overrides.get("mass_factor", 1.0) if overrides else 1.0
    Lm = mass * med["L"] * med["util"]           # usable latent (J)
    if A_port is None:
        A_port = 0.03
    use_fan = medium == "pcm5"

    # States
    Tc = 4.5
    E = 0.0          # store enthalpy above fully-solid at Tm (J); 0 = fully charged
    Tp = med["Tm"]   # fully charged, at melt point
    host_on = False
    damper = False
    charging = False

    def store_T(E):
        if E < 0:
            return med["Tm"] + E / (mass * med["cp_s"])
        if E <= Lm:
            return med["Tm"]
        return med["Tm"] + (E - Lm) / (mass * med["cp_l"])

    n = int(days * DAY / dt)
    stats = dict(in_band=0, above8=0, below2=0, Tmax=-99, Tmin=99,
                 outlet_min=99, host_Wh=0.0, mod_Wh=0.0, fan_Wh=0.0,
                 soc_min=1.0, freeze_min=0)
    # energy bookkeeping (J)
    cab_in = 0.0
    mod_in = 0.0
    E0, Tc0 = E, Tc

    for i in range(n):
        t = i * dt
        Ta = ambient(t, climate)
        g = grid(t)

        # Host thermostat (only if grid)
        if g:
            if Tc > T_SET_ON:
                host_on = True
            elif Tc < T_SET_OFF:
                host_on = False
        else:
            host_on = False
        derate = max(0.5, 1 - 0.01 * (Ta - 32))
        Q_host = host["Q_comp"] * derate if host_on else 0.0
        cop_h = carnot_cop(host["T_evap"], Ta, mod["dT_cond"], host["eta"])
        P_host = Q_host / cop_h if host_on else 0.0

        Q_link = 0.0
        Q_charge = 0.0
        P_mod = 0.0
        P_fan = 0.0
        if with_module:
            Tp = store_T(E)
            # Damper / fan control (thermostatic, ideally a wax actuator)
            if Tc > mod["T_open"]:
                damper = True
            elif Tc < mod["T_close"]:
                damper = False
            Q_link = mod["UA_closed"] * (Tc - Tp)
            if damper and Tc > Tp:
                if use_fan:
                    Qf = mod["eps"] * mod["fan_mcp"] * (Tc - Tp)
                    mcp = mod["fan_mcp"]
                    P_fan = mod["fan_W"]
                else:
                    Qf, mcp = gravity_Q(Tc, Tp, A_port)
                Q_link += Qf
                if mcp > 0:
                    T_out = Tc - Qf / mcp            # air returning to cabinet
                    stats["outlet_min"] = min(stats["outlet_min"], T_out)
                    if T_out < 0.0:
                        stats["freeze_min"] += dt / 60
            # Charging control with hysteresis
            soc = 1 - min(max(E, 0), Lm) / Lm
            if Tp <= med["T_stop"] and E <= 0:
                charging = False
            elif soc < 0.90 or Tp > med["Tm"] + 0.5:
                charging = True
            cop_m = carnot_cop(med["T_evap"], Ta, mod["dT_cond"], mod["eta_comp"])
            if charging:
                f_liq = min(max(E, 0), Lm) / Lm
                Qcap = mod["Q_charge"] * (0.6 + 0.4 * f_liq)   # ice-front derate
                if g:
                    Q_charge = Qcap
                elif pv_peak > 0:
                    Ppv = pv_power(t, pv_peak)
                    Pneed = Qcap / cop_m
                    if Ppv >= 0.4 * Pneed:               # variable-speed minimum
                        Q_charge = min(Qcap, Ppv * cop_m)
                P_mod = Q_charge / cop_m
            # fan heat goes to loop (cabinet side)
            dE = (mod["UA_shell"] * (Ta - Tp) + Q_link - Q_charge) * dt
            E += dE
            mod_in += dE
            stats["soc_min"] = min(stats["soc_min"], soc)

        Q_cab = host["UA"] * (Ta - Tc) + door_load(t, host) - Q_host - Q_link + P_fan
        Tc += Q_cab * dt / host["C"]
        cab_in += Q_cab * dt

        stats["host_Wh"] += P_host * dt / 3600
        stats["mod_Wh"] += P_mod * dt / 3600
        stats["fan_Wh"] += P_fan * dt / 3600
        if 2.0 <= Tc <= 8.0:
            stats["in_band"] += 1
        elif Tc > 8.0:
            stats["above8"] += dt / 60
        else:
            stats["below2"] += dt / 60
        if trace is not None and i % 10 == 0:
            soc_now = (1 - min(max(E, 0), Lm) / Lm) if with_module else 0.0
            trace.append(dict(t_h=t / HOUR, Ta=Ta, Tc=Tc, Tp=(Tp if with_module else None),
                              soc=soc_now, grid=g, damper=(damper if with_module else False),
                              P_mod=P_mod, P_host=P_host,
                              P_pv=(pv_power(t, pv_peak) if pv_peak > 0 else 0.0)))
        stats["Tmax"] = max(stats["Tmax"], Tc)
        stats["Tmin"] = min(stats["Tmin"], Tc)

    stats["in_band"] = 100 * stats["in_band"] / n
    # Conservation check: integrated net heat equals stored-energy change
    stats["cab_residual_J"] = cab_in - host["C"] * (Tc - Tc0)
    stats["mod_residual_J"] = mod_in - (E - E0)
    stats["mass_kg"] = mass
    return stats


def step5():
    hr("STEP 5  Time-stepped simulation (1-min step, 7 days, SYNTHETIC weather and "
       "outages)")
    print("Store sized for 72 h at constant 43 C. Climate: hot_zone_43peak "
          "(26-43 C daily swing).")
    print(f"{'host':20s} {'scenario':22s} {'config':10s} {'%in2-8':>7s} "
          f"{'min>8':>6s} {'min<2':>6s} {'Tmax':>5s} {'Tmin':>5s} {'outMin':>6s} "
          f"{'SOCmin':>6s} {'host kWh':>8s} {'mod kWh':>7s}")
    results = {}
    for hk in HOSTS:
        for scn in ("S1_daily_shedding", "S2_72h_outage", "S3_random_weak_grid",
                    "S4_no_grid_solar_only"):
            configs = [("none", None), ("ice", "ice"), ("pcm5", "pcm5")]
            for name, med in configs:
                s = simulate(hk, med or "ice", scn, "hot_zone_43peak",
                             with_module=med is not None)
                results[(hk, scn, name)] = s
                out = f"{s['outlet_min']:6.1f}" if s["outlet_min"] < 90 else "   n/a"
                soc = f"{s['soc_min']:6.2f}" if med else "   n/a"
                print(f"{hk[:20]:20s} {scn:22s} {name:10s} {s['in_band']:7.1f} "
                      f"{s['above8']:6.0f} {s['below2']:6.0f} {s['Tmax']:5.1f} "
                      f"{s['Tmin']:5.1f} {out} {soc} {s['host_Wh']/1000:8.2f} "
                      f"{(s['mod_Wh']+s['fan_Wh'])/1000:7.2f}")
    worst = max(abs(r["cab_residual_J"]) + abs(r["mod_residual_J"])
                for r in results.values())
    print(f"\nConservation check: max |integrated heat - stored-energy change| over all "
          f"runs = {worst:.3e} J (bookkeeping consistency).")
    print("outMin = coldest air returned to the cabinet while the damper was open "
          "(freeze-risk indicator; must stay > 0 C).")
    print("S4: grid never available, host compressor never runs; module charges from "
          "250 W_p PV only (one cloudy day at 35%).")
    return results


# ---------------------------------------------------------------------------
# STEP 6: cost comparison (ranges; ALL ASSUMPTIONS, 2026 USD, small batch)
# ---------------------------------------------------------------------------
COST = dict(
    tbm_fixed=(590, 1280),            # compressor+controls, HX, enclosure, damper, logger, install
    ice_per_kwh_th=(32, 82),          # water packs + incremental enclosure
    pcm5_per_kwh_th=(115, 280),       # PCM $4-10/kg + containers + enclosure
    pv_kit=(150, 300),                # ~250 W_p panel, mount, cabling
    liion_per_kwh=(350, 700),         # nominal kWh, small LFP pack with BMS, delivered
    liion_dod=0.8,
    inverter=(200, 450),              # inverter/charger able to start the host compressor
    inv_idle_W=(6, 12),
    inv_eff=0.90,
    genset=(250, 700),
    fuel_L_per_h=(0.25, 0.45),
    fuel_price=(1.0, 2.0),
    gen_run_frac=(0.5, 1.0),
    sdd_new=(3000, 6000),             # new PQS SDD fridge incl. PV + install (VERIFY)
)


def crf(r=0.08, n=10):
    return r * (1 + r) ** n / ((1 + r) ** n - 1)


def step6():
    hr("STEP 6  Capital cost to add X hours of holdover (host H2, design 43 C). "
       "Ranges = low/high ASSUMPTIONS.")
    h = HOSTS["H2_vaccine_chest"]
    cop_h = carnot_cop(h["T_evap"], 43, MODULE["dT_cond"], h["eta"])
    print(f"Host COP at 43 C = {cop_h:.2f}")
    print(f"{'hours':>5s} {'kWh_th':>7s} {'TBM-ice $':>13s} {'TBM-pcm5 $':>13s} "
          f"{'Li-ion kWh_nom':>14s} {'Li-ion+inv $':>13s} {'marg. ice $/day':>15s} "
          f"{'marg. Li $/day':>15s}")
    rows = []
    for hours in (4, 12, 24, 48, 72, 120, 168):
        load, kwh_th, _, _ = size_store(h, hours, 43.0, "ice")
        _, kwh_th5, _, _ = size_store(h, hours, 43.0, "pcm5")
        ice = [COST["tbm_fixed"][i] + COST["ice_per_kwh_th"][i] * kwh_th for i in (0, 1)]
        p5 = [COST["tbm_fixed"][i] + COST["pcm5_per_kwh_th"][i] * kwh_th5 for i in (0, 1)]
        cab_kwh = mean_load(h, 43.0) * hours / 1000
        e_use = [(cab_kwh / cop_h + COST["inv_idle_W"][i] * hours / 1000) / COST["inv_eff"]
                 for i in (0, 1)]
        nom = [e / COST["liion_dod"] for e in e_use]
        li = [COST["inverter"][i] + COST["liion_per_kwh"][i] * nom[i] for i in (0, 1)]
        m_ice = [COST["ice_per_kwh_th"][i] * kwh_th / hours * 24 for i in (0, 1)]
        m_li = [COST["liion_per_kwh"][i] * nom[i] / hours * 24 for i in (0, 1)]
        rows.append((hours, ice, li))
        print(f"{hours:5d} {kwh_th:7.2f} {ice[0]:6.0f}-{ice[1]:<6.0f} "
              f"{p5[0]:6.0f}-{p5[1]:<6.0f} {nom[0]:6.2f}-{nom[1]:<6.2f} "
              f"{li[0]:6.0f}-{li[1]:<6.0f} {m_ice[0]:7.0f}-{m_ice[1]:<7.0f} "
              f"{m_li[0]:7.0f}-{m_li[1]:<7.0f}")
    # Break-even (mid-range values)
    mid = lambda r: 0.5 * (r[0] + r[1])
    for hours, ice, li in rows:
        if mid(ice) <= mid(li):
            print(f"Mid-range break-even: TBM-ice capex <= Li-ion+inverter capex from about "
                  f"{hours} h of holdover upward (first tabulated point).")
            break
    else:
        print("Mid-range: TBM-ice never beats Li-ion+inverter capex in the tabulated range.")
    print(f"New SDD refrigerator (replace instead of retrofit): ${COST['sdd_new'][0]}-"
          f"{COST['sdd_new'][1]} (ASSUMPTION, verify with UNICEF Supply Catalogue).")

    print("\nGenerator comparison, annual operating cost only (fuel), for given "
          "outage hours/yr:")
    for oh in (500, 1500, 4380):
        fuel = [oh * COST["gen_run_frac"][i] * COST["fuel_L_per_h"][i] *
                COST["fuel_price"][i] for i in (0, 1)]
        print(f"   {oh:5d} outage h/yr -> fuel ${fuel[0]:6.0f}-{fuel[1]:<6.0f}/yr "
              f"(+ genset ${COST['genset'][0]}-{COST['genset'][1]}, + fuel logistics)")
    print(f"Annualisation factor (8%, 10 y) = {crf():.3f} per $ of capex.")
    print("Not costed: Li-ion replacement in hot climates (calendar ageing), theft, "
          "and vaccine losses avoided. Those may dominate the real decision.")


# ---------------------------------------------------------------------------
# STEP 7: sensitivity and falsification
# ---------------------------------------------------------------------------
def holdover_hours(host_key, medium, overrides=None, climate="hot_zone_43peak",
                   module=True):
    """Hours from the start of a long outage until the cabinet first exceeds 8 C."""
    host = dict(HOSTS[host_key])
    if overrides:
        host.update({k: v for k, v in overrides.items() if k in host})
    # Run S2-like outage starting at t=0 with a full store; measure first >8 C.
    mod = dict(MODULE)
    if overrides:
        mod.update({k: v for k, v in overrides.items() if k in mod})
    med = MEDIA[medium]
    mf = overrides.get("mass_factor", 1.0) if overrides else 1.0
    util = overrides.get("util", med["util"]) if overrides else med["util"]
    _, _, mass, _ = size_store(HOSTS[host_key], 72, 43.0, medium)
    mass *= mf
    Lm = mass * med["L"] * util
    Tc, E, damper, dt = 5.0, 0.0, False, 60.0
    t = 8 * HOUR
    while t < 15 * DAY:
        Ta = ambient(t, climate)
        if E < 0:
            Tp = med["Tm"] + E / (mass * med["cp_s"])
        elif E <= Lm:
            Tp = med["Tm"]
        else:
            Tp = med["Tm"] + (E - Lm) / (mass * med["cp_l"])
        if Tc > mod["T_open"]:
            damper = True
        elif Tc < mod["T_close"]:
            damper = False
        Ql = mod["UA_closed"] * (Tc - Tp) if module else 0.0
        Pf = 0.0
        if module and damper and Tc > Tp:
            if medium == "pcm5":
                Ql += mod["eps"] * mod["fan_mcp"] * (Tc - Tp)
                Pf = mod["fan_W"]
            else:
                Ql += gravity_Q(Tc, Tp, overrides.get("A_port", 0.03)
                                if overrides else 0.03)[0]
        if module:
            E += (mod["UA_shell"] * (Ta - Tp) + Ql) * dt
        Tc += (host["UA"] * (Ta - Tc) + door_load(t, host) * host.get("door_mult", 1)
               - Ql + Pf) * dt / host["C"]
        if Tc > 8.0:
            return (t - 8 * HOUR) / HOUR
        t += dt
    return float("inf")


def step7():
    hr("STEP 7  Sensitivity: holdover hours (host H2, store sized for 72 h at constant "
       "43 C, run in daily 26-43 C swing)")
    base = holdover_hours("H2_vaccine_chest", "ice")
    print(f"Baseline ice: {base:.0f} h    Baseline pcm5: "
          f"{holdover_hours('H2_vaccine_chest', 'pcm5'):.0f} h")
    cases = [
        ("cabinet UA x1.5 (worn gasket / poor host)", dict(UA=0.75)),
        ("cabinet UA x2.0 (domestic-grade host)", dict(UA=1.0)),
        ("door heat x3", dict(door_J=9e3)),
        ("usable latent 0.70 (not 0.85)", dict(util=0.70)),
        ("module shell UA x2", dict(UA_shell=0.60)),
        ("damper leak UA x3", dict(UA_closed=0.30)),
        ("port area halved (0.015 m2)", dict(A_port=0.015)),
        ("exchanger effectiveness 0.4", dict(eps=0.4)),
        ("store mass x0.5", dict(mass_factor=0.5)),
    ]
    for label, ov in cases:
        hi = holdover_hours("H2_vaccine_chest", "ice", ov)
        print(f"   {label:45s} -> {hi:6.0f} h  ({(hi-base)/base*100:+5.0f}%)")
    for hk in HOSTS:
        no_mod = holdover_hours(hk, "ice", module=False)
        print(f"   {'host alone, no module: ' + hk:45s} -> {no_mod:6.1f} h")
    print(f"   {'H1 domestic host with ice module':45s} -> "
          f"{holdover_hours('H1_domestic_upright', 'ice'):6.0f} h")
    print("   Port area and exchanger effectiveness barely matter here because the loop "
          "self-regulates: cabinet warms toward 8 C, dT rises, flow rises. Holdover is "
          "store-limited, not transfer-limited, for H2.")

    print("\nFalsification checks (any one failing kills or reshapes the concept):")
    print("  F1 Measured cabinet UA of real clinic fridges > ~2 W/K -> module too large "
          "to be 'clip-on'; replacement wins.")
    print("  F2 Returned-air temperature < 0 C in a prototype, or local product "
          "temperature < +2 C near the inlet -> ice variant fails freeze safety; "
          "use pcm5+fan.")
    print("  F3 Installed TBM cost >= Li-ion+inverter at the holdover the site needs "
          "(see Step 6), after counting battery replacement -> no economic case.")
    print("  F4 Daily grid/solar window too short to recharge (S1/S3 SOC trends "
          "downward over days) -> capacity mismatch.")
    print("  F5 Retrofit voids PQS prequalification or warranty and buyers "
          "(EPI programmes) will not accept it -> market limited to non-PQS fridges "
          "(pharmacy, insulin, lab).")


if __name__ == "__main__":
    print("TBM model. All inputs ASSUMED; weather/outage/solar SYNTHETIC. "
          "Not measured performance.")
    step1()
    step2()
    step3()
    step4()
    step5()
    step6()
    step7()
