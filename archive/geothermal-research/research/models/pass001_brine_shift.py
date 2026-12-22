"""Pass 001 screening model: shift brine HEAT INPUT in time instead of storing cold.

Hypothesis HB1: at constant cumulative brine extraction, produce less brine in hours when the plant
is turbine-capped or converts heat poorly, and more in hours when the generator has spare
capacity (hot summer), using the wellfield/reservoir as the buffer. No new heat exchangers, no
charging fans.

REJECTION CRITERION (fixed before running; see research/pass-001.md section 4):
  Reject if, with f_max <= 1.2, pump parasitic 5-10% of gross cap, pump exponent 2-3,
  brine-HX NTU 2.5 and a turbine off-design penalty, the gain over the FAIR baseline B2
  (hourly turn-down only, no transfer) is < 1% of annual net energy, OR if exceeding 1%
  requires f_max > 1.2.

MODEL RESULT, screening only. Plant parameters are ASSUMPTIONS [A] shared with
option_a_hybrid.py (isobutane 110 C evaporating, ACC ITD 20 K, NTU 1.8, fan 0.3 MW/(MW/K)).
Weather: KNFL 2024 measured (Iowa Environmental Mesonet). Prices: CAISO SP15 2024 DAM (proxy);
flat $75/MWh (NV PPA range, claim C53).

Brine side [A]:
  Q(f) = Q_NOM * f * (1-exp(-NTU_B/f)) / (1-exp(-NTU_B))   (fixed-UA brine heat exchanger)
  P_pump(f) = PUMP_SHARE * W_CAP * f**N_PUMP
  turbine off-design: gross *= 1 - K_OD*(f-1)**2
Baselines: B1 f=1 always; B2 best f<=1 each hour (turn-down when capped saves pumps/fans).
Candidates: SEASONAL (annual mean f = 1), DIURNAL (daily mean f = 1), optimised hour by hour
with a Lagrange multiplier on extraction (perfect foresight -> an upper bound).
"""
import os, sys, math
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import option_a_hybrid as base

Q_NOM = base.Q_IN
NTU_B = float(os.environ.get("NTU_B", 2.5))
PUMP_SHARE = float(os.environ.get("PUMP_SHARE", 0.08))
N_PUMP = float(os.environ.get("N_PUMP", 2.5))
K_OD = float(os.environ.get("K_OD", 0.5))
F_MAX = float(os.environ.get("F_MAX", 1.2))
F_GRID = np.round(np.arange(0.5, F_MAX + 1e-9, 0.025), 3)
if "DESIGN_AIR" in os.environ:      # sensitivity: move the turbine cap (design air temperature)
    base.W_CAP = Q_NOM * base.eta(float(os.environ["DESIGN_AIR"]) + base.ITD_HOT)


def q_of_f(f):
    return Q_NOM * f * (1 - math.exp(-NTU_B / f)) / (1 - math.exp(-NTU_B))


def net_table(tdb):
    """net[f_index, hour] in MW_e, gross table, and heat-input table."""
    nets, grosses = [], []
    for f in F_GRID:
        q = q_of_f(f)
        best_net = None
        for s in base.SPEEDS:
            g = base.g_air(base.G_FULL, s)
            # solve Tc with heat input q
            lo = np.full(tdb.shape, -10.0); hi = np.full(tdb.shape, 95.0)
            for _ in range(50):
                tc = 0.5 * (lo + hi)
                fx = q * (1 - base.eta(tc)) - g * np.maximum(tc - tdb, 0)
                lo = np.where(fx > 0, tc, lo); hi = np.where(fx > 0, hi, tc)
            tc = 0.5 * (lo + hi)
            gross = np.minimum(q * base.eta(tc) * (1 - K_OD * (f - 1) ** 2), base.W_CAP)
            net = gross - base.K_FAN * base.G_FULL * s ** 3
            if best_net is None:
                best_net, best_gross = net, gross
            else:
                m = net > best_net
                best_net = np.where(m, net, best_net); best_gross = np.where(m, gross, best_gross)
        nets.append(best_net - PUMP_SHARE * base.W_CAP * f ** N_PUMP)
        grosses.append(best_gross)
    return np.array(nets), np.array(grosses)


def allocate(net, value, groups, target=1.0):
    """For each group of hours choose f per hour maximising sum(value*net) - lam*f with mean f = target."""
    choice = np.zeros(net.shape[1], int)
    for idx in groups:
        v = value[idx] * net[:, idx]                   # (nf, nh)
        lo, hi = -1e6, 1e6
        for _ in range(80):
            lam = 0.5 * (lo + hi)
            k = np.argmax(v - lam * F_GRID[:, None], axis=0)
            if F_GRID[k].mean() > target:
                lo = lam
            else:
                hi = lam
        k = np.argmax(v - hi * F_GRID[:, None], axis=0)
        choice[idx] = k
    return choice


def main():
    tdb, twb, _ = base.load_weather()
    price, _ = base.load_prices()
    n = len(tdb)
    net, gross = net_table(tdb)
    i1 = int(np.argmin(abs(F_GRID - 1.0)))
    hrs = np.arange(n)
    pick = lambda k: net[k, hrs]
    b1 = net[i1]
    sub = F_GRID <= 1.0 + 1e-9
    k2 = np.argmax(net[sub], axis=0); b2 = pick(k2)
    flat = np.full(n, 75.0)

    year = [hrs]
    days = [hrs[i:i + 24] for i in range(0, n, 24)]
    results = {}
    for name, groups, val in (("SEASONAL energy", year, flat), ("SEASONAL SP15", year, price),
                              ("DIURNAL energy", days, flat)):
        k = allocate(net, val, groups)
        results[name] = (pick(k), F_GRID[k])

    print(f"Assumptions: NTU_B {NTU_B}, pump {PUMP_SHARE:.0%} of cap x f^{N_PUMP}, K_OD {K_OD}, f_max {F_MAX}, "
          f"ITD {base.ITD_HOT}, cap {base.W_CAP:.2f} MW_e")
    capped = (gross[i1] >= base.W_CAP - 1e-6)
    print(f"B1 (f=1): net {b1.sum()/1e3:.2f} GWh_e; hours at turbine cap {capped.sum()} "
          f"({capped.mean():.0%}); Jul/Jan net {b1[4368:5112].mean()/b1[:744].mean():.0%}")
    fb2 = F_GRID[sub][k2]
    print(f"B2 (turn-down only): net {b2.sum()/1e3:.2f} GWh_e (+{(b2.sum()-b1.sum())/b1.sum():.2%} vs B1), "
          f"mean f {fb2.mean():.3f} (brine left unproduced {1-fb2.mean():.1%})")
    print("\ncase               net GWh_e  vs B1    vs B2    mean f  f range     $k/yr vs B2 (flat75)  $k/yr vs B2 (SP15)")
    for name, (nt, f) in results.items():
        d2 = nt - b2
        print(f"{name:<18}{nt.sum()/1e3:9.2f}  {(nt.sum()-b1.sum())/b1.sum():+6.2%}  {d2.sum()/b1.sum():+6.2%}"
              f"  {f.mean():6.3f}  {f.min():.2f}-{f.max():.2f}   {(d2*flat).sum()/1e3:10.0f}          {(d2*price).sum()/1e3:10.0f}")
    # seasonal profile of the energy-optimal schedule
    nt, f = results["SEASONAL energy"]
    print("\nmonth  mean_f  B1_net  SEAS_net  (MW_e)")
    edges = [0, 744, 1440, 2184, 2904, 3648, 4368, 5112, 5856, 6576, 7320, 8040, 8784]
    for m in range(12):
        sl = slice(edges[m], edges[m + 1])
        print(f"{m+1:>5}  {f[sl].mean():6.3f}  {b1[sl].mean():6.2f}  {nt[sl].mean():7.2f}")
    # marginal conversion of brine heat in hot vs capped hours (MWh_e per MWh_th of extra heat at f=1)
    j = int(np.argmin(abs(F_GRID - 1.05)))
    dq = q_of_f(F_GRID[j]) - q_of_f(1.0)
    marg = (net[j] - net[i1]) / dq
    hot = tdb > 30
    print(f"\nmarginal net per extra MWh_th (f 1.00->1.05): hot hours {marg[hot].mean():.3f}, "
          f"capped hours {marg[capped].mean():.3f}, all {marg.mean():.3f}")
    crf = base.CRF + base.OM
    d = results["SEASONAL energy"][0] - b2
    print(f"break-even capex for pump/well upgrades enabling SEASONAL (flat $75): ${(d*flat).sum()/crf/1e6:.2f}M")


if __name__ == "__main__":
    main()
