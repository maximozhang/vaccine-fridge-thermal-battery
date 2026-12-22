"""Simple subcritical isobutane ORC: how net cycle work changes with condensing temperature.

MODEL RESULT, illustrative only. Assumptions (all [A]):
- saturated vapor at turbine inlet, evaporating at T_EVAP
- turbine isentropic efficiency 0.85, pump 0.75
- heat input per kg working fluid from the cycle state points (fixed evaporating T,
  i.e. brine-side pinch effects ignored)
- no ACC fan power, no brine pump power (these are plant parasitics, not cycle work)

Run:  python research/models/orc_sensitivity.py
"""
from CoolProp.CoolProp import PropsSI as P

FLUID = "Isobutane"
T_EVAP = 110 + 273.15      # K  (critical point ~134.7 C)
ETA_T, ETA_P = 0.85, 0.75


def cycle(t_cond_c):
    tc = t_cond_c + 273.15
    p_lo = P("P", "T", tc, "Q", 0, FLUID)
    p_hi = P("P", "T", T_EVAP, "Q", 1, FLUID)
    h1 = P("H", "T", tc, "Q", 0, FLUID); s1 = P("S", "T", tc, "Q", 0, FLUID)
    h2s = P("H", "P", p_hi, "S", s1, FLUID); h2 = h1 + (h2s - h1) / ETA_P
    h3 = P("H", "T", T_EVAP, "Q", 1, FLUID); s3 = P("S", "T", T_EVAP, "Q", 1, FLUID)
    h4s = P("H", "P", p_lo, "S", s3, FLUID); h4 = h3 - ETA_T * (h3 - h4s)
    w_net = (h3 - h4) - (h2 - h1)
    q_in = h3 - h2
    q_out = h4 - h1
    assert abs(q_in - w_net - q_out) < 1e-6 * q_in   # energy balance
    return w_net / q_in, q_out / q_in, p_lo / 1e5


def main():
    print("T_cond  eta_cycle  heat_rejected/heat_in  p_cond(bar)")
    res = {}
    for t in (25, 30, 35, 40, 45, 50, 55):
        eta, rej, p = cycle(t)
        res[t] = (eta, rej)
        print(f"{t:>5} C   {eta:6.3f}       {rej:6.3f}            {p:5.2f}")

    print("\nIf a cold store lets the plant condense at 30 C instead of 50 C, at fixed heat input:")
    e50, r50 = res[50]; e30, r30 = res[30]
    gain = e30 - e50                       # extra kWh_e per kWh_th of heat input
    print(f"  extra work = {gain:.3f} kWh_e per kWh_th of heat input "
          f"({gain/e50:.0%} more output)")
    # store absorbs all rejected heat during those hours
    print(f"  recovery ratio R = extra work / heat dumped into store = {gain / r30:.3f} "
          f"kWh_e per kWh_th stored")
    per_k = gain / e50 / 20
    print(f"  ~{per_k:.1%} more cycle output per K of lower condensing temperature")


if __name__ == "__main__":
    main()
