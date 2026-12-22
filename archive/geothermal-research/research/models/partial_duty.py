"""Partial-duty cold store in PARALLEL with an existing ACC (one shared condensing temperature).

Question tested: does carrying only part of the duty with the store (and letting the ACC keep
rejecting to 40 C air) give more electricity per unit of stored water than full-load storage?

MODEL RESULT, illustrative. Assumptions [A]:
- 100 MW_th heat input, fixed.
- Cycle efficiency eta(Tc) is linear in Tc, fit to research/models/orc_sensitivity.py
  (0.131 at 30 C, 0.100 at 50 C).
- ACC at fixed airflow: Q_acc = G_acc * (Tc - T_amb), with G_acc sized so the ACC alone gives
  Tc = 50 C at 40 C ambient. If Tc < T_amb, the ACC is bypassed (Q_acc = 0).
- Store heat exchanger: Q_s = eps * C_w * (Tc - T_store_in), with eps = 0.8. Water returns to the
  store warmer by Q_s / C_w.
- 6 h discharge; store volume = water flow x 6 h. No pumping power, no heat leaks.
"""
CP = 4.186e-3          # MJ/(kg K)
Q_IN, T_AMB, T_S, EPS, HOURS = 100.0, 40.0, 20.0, 0.8, 6.0


def eta(tc):
    return 0.131 - (0.131 - 0.100) / 20.0 * (tc - 30.0)


G_ACC = Q_IN * (1 - eta(50.0)) / (50.0 - T_AMB)   # MW/K


def solve(c_w):
    """Find Tc where (ACC + store) rejection = Q_in - W(Tc). Bisection."""
    lo, hi = T_S + 1e-6, 60.0
    for _ in range(100):
        tc = (lo + hi) / 2
        q_need = Q_IN * (1 - eta(tc))
        q_cap = max(0.0, G_ACC * (tc - T_AMB)) + EPS * c_w * (tc - T_S)
        lo, hi = (tc, hi) if q_cap < q_need else (lo, tc)
    q_s = EPS * c_w * (tc - T_S)
    q_acc = max(0.0, G_ACC * (tc - T_AMB))
    # energy balance check
    assert abs(q_s + q_acc - Q_IN * (1 - eta(tc))) < 1e-6
    return tc, q_s, q_s / c_w


def main():
    w0 = Q_IN * eta(50.0)
    print(f"Baseline (ACC only, 40 C air): Tc=50.0 C, W={w0:.1f} MW_e, ACC conductance {G_ACC:.1f} MW/K\n")
    print("store flow  Tc     extra W   store duty  water dT  volume(6h)  R            extra kWh_e")
    print("C_w MW/K    C      MW_e      MW_th       K         m3          kWh_e/kWh_th  per m3")
    for c_w in (0.5, 1, 2, 3, 4.5, 6, 9, 15):
        tc, q_s, dT = solve(c_w)
        dw = Q_IN * eta(tc) - w0
        vol = c_w / CP * HOURS * 3600 / 1000          # m3 of water cycled in 6 h
        r = dw / q_s
        print(f"{c_w:>5}      {tc:5.1f}  {dw:6.2f}    {q_s:6.1f}      {dT:5.1f}    {vol:8,.0f}    "
              f"{r:.4f}       {dw*HOURS*1000/vol:.2f}")


if __name__ == "__main__":
    main()
