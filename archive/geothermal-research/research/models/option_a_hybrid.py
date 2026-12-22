"""Option A test: a price-dispatched supplemental cold store vs incumbent supplements.

Question (Option A, user-pasted 2026-11-23): does a night-air-charged supplemental cold store,
discharged only in the most valuable hours, beat (i) deluge/evaporative cooling and
(ii) simply adding the same dry-cooler capacity to the ACC, on net kWh_e and $ per year?

MODEL RESULT, illustrative. Plant parameters are ASSUMPTIONS [A], not plant data.
Weather and prices are MEASURED public data (not plant data):
  - Hourly weather: Fallon NAS (KNFL), NV, 2024, Iowa Environmental Mesonet ASOS archive,
    research/data/asos_NFL_2024.csv (gaps linearly interpolated; ~90% hourly coverage).
  - Hourly prices: CAISO OASIS day-ahead LMP, TH_SP15_GEN-APND, 2024,
    research/data/caiso/*.csv. SP15 is a PROXY for a time-varying price exposure; most Nevada
    binary plants sell under PPAs whose structure is unverified (claim C32).

Plant model [A]:
  - Fixed brine heat input Q_IN; isobutane subcritical cycle (CoolProp, same as
    orc_sensitivity.py) gives cycle efficiency eta(Tc) incl. feed pump; fit as a cubic.
  - Turbine/generator cap: gross <= W(Tc = T_CAP_TC). Below that the fans throttle.
  - ACC: Q = eps*C_air*(Tc - T_in), eps = 1-exp(-NTU); per fan speed s: C_air ~ s,
    UA ~ s^0.6. Fan power = K_FAN * G_full * s^3. Fan speed chosen hourly to maximise net.
  - Net = gross - ACC fans - supplement parasitics. Brine pumps are constant and cancel in deltas.

Supplements (same boundary: delta net MWh_e, delta revenue, capex, water):
  DELUGE   evaporative pre-cooling of ACC inlet air: T_in = Tdb - E_DEL*(Tdb - Twb), run on the
           hours where delta revenue exceeds water cost, up to DEL_HOURS per year.
  BAYS     the same dry-cooler conductance G_C added to the ACC (D012 comparator).
  STORE    Option A: two-zone stratified pit (cold/warm), charged by G_C dry coolers when the
           air is cold, discharged through a supplementary condenser in the highest-value
           hours of each day (perfect day-ahead foresight of prices and weather).
  STORE+   same, but coolers also act as an indirect condenser in hours they are not charging,
           and the discharge return water is cooled by them when possible.
"""
import csv, glob, math, os, sys
from datetime import datetime, timedelta, timezone
import numpy as np
from CoolProp.CoolProp import PropsSI, HAPropsSI

ROOT = os.path.join(os.path.dirname(__file__), "..")
CP_W = 4.186e-3            # MJ/(kg K)
RHO_W = 1000.0
H_FG = 2.43                # MJ/kg

# ---------------- plant assumptions [A] ----------------
Q_IN = 150.0               # MW_th brine heat input
ITD_HOT = float(os.environ.get("ITD", 20.0))   # K, Tc - T_air with full fans (NREL 48765 Fig.3: ~24-26 K)
NTU_FULL = 1.8              # air rise ~0.84*ITD; NREL 48765 Fig.3 design air 3->24 C at ITD ~25 K
K_FAN = 0.30               # MW_e fan per MW/K at full speed (NREL 48765 Fig.3 -> ~0.32; EPRI 1005358 -> 0.15-0.5)
T_CAP_TC = 10.0 + ITD_HOT  # turbine sized for design air 10 C (NREL 58024 p.8 design air 10 C)
SPEEDS = np.array([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0])


# ---------------- cycle ----------------
def _cycle_eta(tc_c, fluid="Isobutane", t_evap=110.0, eta_t=0.85, eta_p=0.75):
    tc = tc_c + 273.15; te = t_evap + 273.15
    p_lo = PropsSI("P", "T", tc, "Q", 0, fluid); p_hi = PropsSI("P", "T", te, "Q", 1, fluid)
    h1 = PropsSI("H", "T", tc, "Q", 0, fluid); s1 = PropsSI("S", "T", tc, "Q", 0, fluid)
    h2 = h1 + (PropsSI("H", "P", p_hi, "S", s1, fluid) - h1) / eta_p
    h3 = PropsSI("H", "T", te, "Q", 1, fluid); s3 = PropsSI("S", "T", te, "Q", 1, fluid)
    h4 = h3 - eta_t * (h3 - PropsSI("H", "P", p_lo, "S", s3, fluid))
    return ((h3 - h4) - (h2 - h1)) / (h3 - h2)


_TFIT = np.arange(0, 71, 2.0)
_EFIT = np.polyfit(_TFIT, [_cycle_eta(t) for t in _TFIT], 3)


def eta(tc):
    return np.polyval(_EFIT, tc)


W_CAP = Q_IN * eta(T_CAP_TC)
G_FULL = Q_IN * (1 - eta(35 + ITD_HOT)) / ITD_HOT     # MW/K at full fans


def g_air(g_full, s):
    c_full = g_full / (1 - math.exp(-NTU_FULL))
    c = c_full * s
    ntu = NTU_FULL * s ** 0.6 / s
    return c * (1 - np.exp(-ntu))


# ---------------- data ----------------
def load_weather():
    path = os.path.join(ROOT, "data", "asos_NFL_2024.csv")
    t0 = datetime(2024, 1, 1, tzinfo=timezone.utc)
    n = 8784
    tdb = np.full(n, np.nan); tdp = np.full(n, np.nan)
    with open(path) as f:
        for r in csv.DictReader(f):
            if r["tmpf"] == "M":
                continue
            ts = datetime.strptime(r["valid"], "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)
            i = int(round((ts - t0).total_seconds() / 3600))
            if 0 <= i < n:
                tdb[i] = (float(r["tmpf"]) - 32) / 1.8
                if r["dwpf"] != "M":
                    tdp[i] = (float(r["dwpf"]) - 32) / 1.8
    cov = np.isfinite(tdb).mean()
    idx = np.arange(n)
    for a in (tdb, tdp):
        ok = np.isfinite(a)
        a[~ok] = np.interp(idx[~ok], idx[ok], a[ok])
    tdp = np.minimum(tdp, tdb - 0.1)
    p_atm = 88_000.0   # Pa, ~1,200 m elevation
    twb = np.array([HAPropsSI("Twb", "T", t + 273.15, "Tdp", d + 273.15, "P", p_atm) - 273.15
                    for t, d in zip(tdb, tdp)])
    return tdb, twb, cov


def load_prices():
    t0 = datetime(2024, 1, 1, tzinfo=timezone.utc)
    n = 8784
    p = np.full(n, np.nan)
    for fn in glob.glob(os.path.join(ROOT, "data", "caiso", "*.csv")):
        with open(fn) as f:
            for r in csv.DictReader(f):
                if r["LMP_TYPE"] != "LMP":
                    continue
                ts = datetime.fromisoformat(r["INTERVALSTARTTIME_GMT"])
                i = int(round((ts - t0).total_seconds() / 3600))
                if 0 <= i < n:
                    p[i] = float(r["MW"])
    cov = np.isfinite(p).mean()
    idx = np.arange(n); ok = np.isfinite(p)
    p[~ok] = np.interp(idx[~ok], idx[ok], p[ok])
    return p, cov


# ---------------- plant solver (vectorised over hours) ----------------
def solve_tc(t_in, g, gx=0.0, tx=0.0):
    """Tc s.t. Q_IN(1-eta) = g*max(Tc-t_in,0) + gx*max(Tc-tx,0)."""
    t_in = np.asarray(t_in, float)
    lo = np.full(t_in.shape, -10.0); hi = np.full(t_in.shape, 90.0)
    for _ in range(50):
        tc = 0.5 * (lo + hi)
        f = Q_IN * (1 - eta(tc)) - g * np.maximum(tc - t_in, 0) - gx * np.maximum(tc - tx, 0)
        lo = np.where(f > 0, tc, lo); hi = np.where(f > 0, hi, tc)
    return 0.5 * (lo + hi)


def plant(t_in, g_full, gx=0.0, tx=0.0):
    """Best fan speed per hour. Returns gross, net (before supplement pumps), Tc, Q_x."""
    best = None
    for s in SPEEDS:
        g = g_air(g_full, s)
        tc = solve_tc(t_in, g, gx, tx)
        gross = np.minimum(Q_IN * eta(tc), W_CAP)
        net = gross - K_FAN * g_full * s ** 3
        if best is None:
            best = [gross, net, tc]
        else:
            m = net > best[1]
            best = [np.where(m, gross, best[0]), np.where(m, net, best[1]), np.where(m, tc, best[2])]
    qx = gx * np.maximum(best[2] - tx, 0)
    return best[0], best[1], best[2], qx


# ---------------- store (Option A) ----------------
TG = np.arange(6.0, 46.0, 1.0)      # cold-zone temperature grid for lookup tables


def discharge_tables(tdb, gx, net0):
    """Full-flow discharge gain (MW_e, before pumps) and store heat input (MW_th) vs T_cold."""
    gain = np.empty((len(TG), len(tdb))); q = np.empty_like(gain)
    for k, t in enumerate(TG):
        _, net_d, _, qx = plant(tdb, G_FULL, gx, t)
        gain[k] = net_d - net0; q[k] = qx
    return gain, q


def _interp(tab, t, h):
    k = np.clip((t - TG[0]) / (TG[1] - TG[0]), 0, len(TG) - 1.0001)
    k0 = int(k); f = k - k0
    return tab[k0, h] * (1 - f) + tab[k0 + 1, h] * f


def lh_of(h):
    return (h - 8) % 24


def run_store(tdb, price, vol, g_c, net0, hours_dis=5.0, eps_hx=0.8, eps_c=0.6, head_m=float(os.environ.get('HEAD', 20.0)),
              score="price", shared=False, loss_per_day=0.01, s_c=float(os.environ.get('S_C', 1.0))):
    """Two-zone stratified store (perfect day-ahead foresight). Returns hourly delta-net MW_e."""
    n = len(tdb)
    m_tot = RHO_W * vol
    c_w = m_tot * CP_W / (hours_dis * 3600)          # MW/K discharge capacity rate
    gx = eps_hx * c_w
    c_wc = g_c / eps_c                               # cooler water capacity rate MW/K
    pump = lambda c: RHO_W * 9.81 * head_m * (c / CP_W / RHO_W) / 0.75 / 1e6   # MW_e
    eps_c = eps_c * g_air(1.0, s_c) / g_air(1.0, 1.0)      # cooler at reduced fan speed s_c
    pump_dis, pump_chg, fan_c = pump(c_w), pump(c_wc), K_FAN * g_c * s_c ** 3
    gain_t, q_t = discharge_tables(tdb, gx, net0)
    d_ind = np.zeros(n)
    if shared:   # coolers + supplementary condenser as an indirect (water-loop) condenser
        g_ind = 1.0 / (1.0 / g_c + 1.0 / gx)
        _, net_i, _, _ = plant(tdb, G_FULL, g_ind, tdb)
        d_ind = np.maximum(net_i - net0 - fan_c - pump_chg, 0.0)
    mc, tcold, mw, twarm = m_tot, 18.0, 0.0, 30.0
    dnet = np.zeros(n); qdis = np.zeros(n); qchg = np.zeros(n); mode = np.zeros(n, int)
    w_score = price if score == "price" else tdb
    chg_per_dis_h = (fan_c + pump_chg) * (c_w / c_wc)   # MWh_e of charging per full-flow discharge hour
    m_hr_dis = c_w / CP_W * 3600                     # kg per full-flow hour
    for i0 in range(14, n, 24):                      # 06:00 PST = 14:00 UTC
        hrs = np.arange(i0, min(i0 + 24, n))
        lh = (hrs - 8) % 24
        cand = hrs[(lh >= 10) & (lh < 22)]
        g_est = np.array([_interp(gain_t, tcold, h) for h in cand]) - pump_dis
        # an hour is worth discharging only if its value beats the cost of re-charging that water
        p_night = np.min(price[hrs]) if score != "flat" else price[i0]
        worth = (g_est - d_ind[cand]) * price[cand] - chg_per_dis_h * max(p_night, 0.0)
        rank = w_score[cand] if score != "price" else worth
        n_av = int(math.ceil(mc / m_hr_dis))
        order = np.argsort(-rank)
        chosen = set([int(cand[j]) for j in order if worth[j] > 0][:n_av])
        if mc > 1 and mw > 1:                        # standing heat gain (lumped)
            tcold += loss_per_day * (twarm - tcold)
        for h in hrs:
            if h in chosen and mc > 1.0:
                frac = min(1.0, mc / m_hr_dis)
                d = frac * _interp(gain_t, tcold, h) - pump_dis * frac
                q = frac * _interp(q_t, tcold, h)
                m = m_hr_dis * frac
                t_ret = tcold + q * 3600 / (m * CP_W)
                mc -= m
                twarm = (mw * twarm + m * t_ret) / (mw + m); mw += m
                dnet[h] = d; qdis[h] = q; mode[h] = 1
            elif mw > 1.0 and tdb[h] < twarm - 3.0 and lh_of(h) not in range(10, 22):
                m = min(mw, c_wc / CP_W * 3600)
                t_out = twarm - eps_c * (twarm - tdb[h])
                qchg[h] = m * CP_W * (twarm - t_out) / 3600
                tcold = (mc * tcold + m * t_out) / (mc + m) if mc > 1 else t_out
                mc += m; mw -= m
                dnet[h] = -(fan_c + pump_chg) * m / (c_wc / CP_W * 3600); mode[h] = 2
            elif shared:
                dnet[h] = d_ind[h]; mode[h] = 3
    return dnet, dict(c_w=c_w, gx=gx, pump_dis=pump_dis, qdis=qdis, qchg=qchg, mode=mode)


# ---------------- economics ----------------
CRF = 0.07 / (1 - 1.07 ** -20)       # 20 yr, 7% [A]
OM = 0.02                            # of capex per year [A]
# cost assumptions; sources/derivations in research/claims.csv C46-C52
COST = dict(
    G=float(os.environ.get("C_G", 2.0e6)),     # $ per MW/K ACC bay / dry cooler (EPRI 1005358 ~$1.75-1.85M/(MW/K), 2004$)
    PIT=float(os.environ.get("C_PIT", 50.0)),  # $ per m3 lined covered pit (IEA DHC Annex XII Tab.9: EUR21-83/m3)
    HX=float(os.environ.get("C_HX", 0.3e6)),   # $ per MW/K of supplementary condenser UA [A]
    DEL=0.10e6,   # $ deluge retrofit capex (NREL 48765 Tab.8: $0.06M at ~20 MW) [A, scaled up]
    DEL_OM=30e3,  # $/yr deluge maintenance + post-wash (Kutscher 2002: $22k/yr at 1 MW) [A]
    WATER=float(os.environ.get("WATER", 0.5)), # $ per m3 (NREL 48765 p.37: $0.36/m3; EPRI: Steamboat $0.18-0.64/m3)
)


def main(argv):
    tdb, twb, wcov = load_weather()
    price_rt, pcov = load_prices()
    n = len(tdb)
    flat = np.full(n, 75.0)          # NV geothermal PPA ~$69-86 flat (NV Energy REN-3a; Hernandez SGW 2016)
    print(f"ITD {ITD_HOT} K. Weather KNFL 2024: hourly coverage {wcov:.1%} (rest interpolated); "
          f"max {tdb.max():.1f} C, mean {tdb.mean():.1f} C, hours >35 C: {(tdb > 35).sum()}")
    print(f"Prices SP15 DAM 2024: coverage {pcov:.1%}; mean ${price_rt.mean():.1f}/MWh, "
          f"p95 ${np.percentile(price_rt, 95):.0f}, max ${price_rt.max():.0f}, min ${price_rt.min():.0f}")
    gross0, net0, tc0, _ = plant(tdb, G_FULL)
    g = g_air(G_FULL, 1.0); tc = solve_tc(np.array([40.0]), g)
    assert abs(Q_IN - Q_IN * eta(tc[0]) - g * (tc[0] - 40)) < 1e-6      # energy balance
    assert np.allclose(plant(tdb[:48], G_FULL, 0.0, 0.0)[1], net0[:48])  # zero-size limit
    hot = tdb > 30
    slope = np.polyfit(tdb[hot], net0[hot], 1)[0]
    print(f"Plant [A]: Q_in {Q_IN} MW_th, G_full {G_FULL:.2f} MW/K, fan max {K_FAN*G_FULL:.2f} MW_e, "
          f"gross cap {W_CAP:.2f} MW_e")
    print(f"  annual gross {gross0.sum()/1e3:.1f} GWh, net {net0.sum()/1e3:.1f} GWh; "
          f"Jan mean net {net0[:744].mean():.2f} MW, Jul {net0[4368:5112].mean():.2f} MW; "
          f"hot-hour slope {slope*1e3:.0f} kW_e/K ({-slope/W_CAP:.1%} of cap per K; NREL 48765: 198-254 kW/K)")
    print(f"  baseline revenue: flat ${np.sum(net0*flat)/1e6:.2f}M, SP15 ${np.sum(net0*price_rt)/1e6:.2f}M; "
          f"SP15 value factor of hours >30C: {price_rt[hot].mean()/price_rt.mean():.2f}")

    top = np.argsort(-price_rt)[:100]
    rows = []

    def report(name, dnet, capex, om=0.0, water_m3=0.0, extra=""):
        mwh = dnet.sum(); ann = capex * (CRF + OM) + om + water_m3 * COST["WATER"]
        rf = float((dnet * flat).sum()); rp = float((dnet * price_rt).sum())
        rows.append(dict(name=name, mwh=mwh, rf=rf, rp=rp, capex=capex, ann=ann, w=water_m3, firm=dnet[top].mean()))
        print(f"{name:<36}{mwh:8.0f}{capex/1e6:7.2f}{ann/1e3:7.0f}{ann/max(mwh,1e-9):7.0f}"
              f"{(rf-ann)/1e3:8.0f}{(rp-ann)/1e3:8.0f}{rp/max(mwh,1e-9):6.0f}{dnet[top].mean():6.2f}"
              f"{water_m3/1e3:7.0f}  {extra}")

    print("\nSupplement                           dMWh_e  capex  ann.$k  $/MWh  net$k/yr net$k/yr capt  MW@top  water")
    print("                                     net/yr  M$     cost    LCOE   flat75  SP15    $/MWh 100p   km3/yr")

    c_full = G_FULL / (1 - math.exp(-NTU_FULL))
    for e_del, cap_h in ((0.3, 1000), (0.6, 1000), (0.6, 2000)):
        t_in = tdb - e_del * (tdb - twb)
        _, net_d, _, _ = plant(t_in, G_FULL)
        gain = net_d - net0
        water = c_full * (tdb - t_in) * 3600 / H_FG / RHO_W * 1.3     # m3/h; 1.3x overspray/blowdown [A]
        v = gain * price_rt - water * COST["WATER"]
        idx = np.argsort(-v)[:cap_h]; idx = idx[v[idx] > 0]
        dn = np.zeros(n); dn[idx] = gain[idx]
        w = water[idx].sum()
        r = gain[idx].sum() / (w / 1.3 * RHO_W * H_FG / 3600)
        report(f"DELUGE eff={e_del} <={cap_h} h", dn, COST["DEL"], COST["DEL_OM"], w,
               f"R={r:.3f}, {w*1e3/max(dn.sum()*1e3,1e-9):.0f} L/kWh_e (NREL 48765: ~21-29)")

    gcs = [float(x) for x in os.environ.get("GCS", "1,2,4").split(",")]
    vols = [int(x) for x in os.environ.get("VOLS", "10000,25000,50000").split(",")]
    for g_c in gcs:
        _, net_b, _, _ = plant(tdb, G_FULL + g_c)
        report(f"BAYS +{g_c:.0f} MW/K on ACC", net_b - net0, COST["G"] * g_c)
        for vol in vols:
            for sc, sh in (("price", False), ("temp", False), ("price", True)):
                dn, d = run_store(tdb, price_rt, vol, g_c, net0, score=sc, shared=sh)
                capex = COST["G"] * g_c + COST["PIT"] * vol + COST["HX"] * d["gx"] / 0.8 * 1.61
                qd = d["qdis"].sum()
                rr = dn[d["mode"] == 1].sum() / max(qd, 1e-9)
                tag = "STORE+shared" if sh else f"STORE ({sc})"
                report(f"{tag} {vol//1000}k m3 G_c{g_c:.0f}", dn, capex, 0, 0,
                       f"R={rr:.4f}, discharged {qd/1e3:.1f} GWh_th, {np.sum(d['mode']==1)} h")
    return rows


if __name__ == "__main__":
    main(sys.argv)
