"""Back-of-envelope bounds for the problem brief (context/problem-brief.md).

Every input below is an ASSUMPTION unless a source is named in research/claims.csv.
Outputs are MODEL RESULTS (order-of-magnitude), not plant data. No measured
plant performance is used here.

Run:  python research/models/bounds.py
"""
from itertools import product

# --- physical constants (textbook values) ---
CP_W = 4.186        # kJ/(kg K), liquid water
RHO_W = 1000.0      # kg/m3
L_ICE = 334.0       # kJ/kg, latent heat of fusion of water
RHO_ICE = 917.0     # kg/m3
KJ_PER_KWH = 3600.0


def plant_heat_rejection(p_net_mwe, eta_net, parasitic_frac):
    """Return (Q_in, P_gross, Q_rej) in MW for a binary plant.

    eta_net        = P_net / Q_in          (ASSUMPTION range 0.10-0.13)
    parasitic_frac = (P_gross - P_net)/P_gross  (ASSUMPTION 0.15-0.30, fans+pumps)
    Energy balance: Q_in = P_gross + Q_rej (parasitics end up as heat elsewhere;
    ignored here, which slightly overstates nothing material at this precision).
    """
    q_in = p_net_mwe / eta_net
    p_gross = p_net_mwe / (1.0 - parasitic_frac)
    q_rej = q_in - p_gross
    assert abs(q_in - (p_gross + q_rej)) < 1e-9
    assert q_rej > 0
    return q_in, p_gross, q_rej


def chilled_water_kwh_per_m3(dT):
    return RHO_W * CP_W * dT / KJ_PER_KWH


def ice_kwh_per_m3():
    return RHO_ICE * L_ICE / KJ_PER_KWH


def span(values):
    return f"{min(values):,.0f} - {max(values):,.0f}"


def main():
    # unit / limiting-case checks
    assert abs(chilled_water_kwh_per_m3(10) - 11.63) < 0.01
    assert abs(ice_kwh_per_m3() - 85.1) < 0.2
    assert chilled_water_kwh_per_m3(0) == 0

    P_NET = 20.0  # MW_e net, illustrative mid-size air-cooled binary plant (ASSUMPTION)

    print("== 1. Heat rejected by a 20 MW_e (net) binary plant ==")
    rej = []
    for eta, f in product([0.10, 0.12, 0.13], [0.15, 0.20, 0.30]):
        q_in, p_g, q_rej = plant_heat_rejection(P_NET, eta, f)
        rej.append(q_rej)
    print(f"Q_rej range: {span(rej)} MW_th  (eta_net 0.10-0.13, parasitics 15-30%)")
    q_c = plant_heat_rejection(P_NET, 0.12, 0.20)[2]
    print(f"central case: {q_c:.0f} MW_th")

    print("\n== 2. Daily storage needed to carry a share of rejection on a hot afternoon ==")
    store = [q * s * h for q, s, h in product(rej, [0.2, 0.3, 0.4], [4, 6, 8])]
    print(f"stored cold: {span(store)} MWh_th  (share 20-40%, 4-8 h)")
    e_c = q_c * 0.3 * 6
    print(f"central (30%, 6 h): {e_c:.0f} MWh_th")
    for dT in (5, 10, 15):
        v = e_c * 1000 / chilled_water_kwh_per_m3(dT)
        print(f"  chilled water, dT={dT:>2} K: {v:,.0f} m3  ({v*264.172/1e6:.1f} M gal)")
    v_ice = e_c * 1000 / ice_kwh_per_m3()
    print(f"  ice (latent only, 100% packing): {v_ice:,.0f} m3  (needs sub-zero charging)")

    print("\n== 3. Radiative sky cooling as the charging source (H3) ==")
    # ASSUMPTION: 40-100 W/m2 net nighttime sub-ambient cooling power; 10 h night.
    for frac in (1.0, 0.2):
        areas = [e_c * 1e6 * frac / (w * 10) for w in (40, 70, 100)]  # m2
        print(f"  sky panels supplying {frac:.0%} of {e_c:.0f} MWh_th: "
              f"{min(areas)/1e4:,.0f} - {max(areas)/1e4:,.0f} ha")

    print("\n== 4. Seasonal storage (H1): energy over a summer ==")
    # ASSUMPTION: 800-1500 'hot' hours/yr, 20-40% of rejection displaced.
    seas = [q_c * s * h / 1000 for s, h in product([0.2, 0.3, 0.4], [800, 1500])]
    print(f"  seasonal cold: {span(seas)} GWh_th")
    e_s = q_c * 0.3 * 1000 / 1000  # GWh_th, central 1000 h
    print(f"  central (30%, 1000 h): {e_s:.0f} GWh_th")
    ice_t = e_s * 1e6 / (L_ICE / KJ_PER_KWH * 1000)  # tonnes
    print(f"  as winter-made ice: {ice_t/1e3:,.0f} kt  = {ice_t/0.917/1e3:,.0f} thousand m3 "
          f"(a 10 m high pile over ~{ice_t/0.917/10/1e4:.0f} ha), before melt losses")
    # saturated aquifer volumetric heat capacity ~2.5-3.0 MJ/(m3 K) (ASSUMPTION)
    for c_aq, dT in ((2.5, 8), (3.0, 12)):
        v = e_s * 3.6e6 / (c_aq * dT)  # m3  (GWh -> MJ: *3.6e6)
        print(f"  aquifer (C={c_aq} MJ/m3K, dT={dT} K, 100% recovery): {v/1e6:.1f} M m3")


if __name__ == "__main__":
    main()
