"""
First-principles cost re-evaluation of the Thermal Battery Module (TBM) and simpler variants.

Every BOM line is tagged with its price source:
  UNICEF   = UNICEF Supply Division price data / Supply Catalogue (FCA, excl. install)
  RETAIL   = 2026 retail listing found by web search (single listing unless noted)
  ASSUME   = engineering assumption (no price found); flagged for quoting
Thermal results reuse tbm_model.py (assumed host parameters, design ambient 43 C constant).

Run from the project root:
  python "vaccine-fridge-thermal-battery/models/cost_model.py"
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tbm_model as tm  # noqa: E402

H2 = tm.HOSTS["H2_vaccine_chest"]
H1 = tm.HOSTS["H1_domestic_upright"]
PACK_L = 0.6                              # standard 0.6 L water pack
PACK_KWH = PACK_L * tm.L_ICE * 0.85 / 3.6e6   # usable latent per pack, kWh_th (0.047)
EUR_USD = 1.10                            # ASSUME exchange rate for EUR-priced UNICEF rows

# --------------------------------------------------------------------------- prices
P = {
    # Refrigeration hardware (only needed by the self-charging TBM)
    "dc_compressor":   (200, 280, "RETAIL", "Secop BD35F + 101N0212 controller; US retail $223-250 compressor"),
    "condenser_fan":   (25, 50, "ASSUME", "static or fan-cooled condenser, 12 V fan"),
    "evaporator":      (40, 120, "ASSUME", "1-3 roll-bond plates (spec had 11; reduced)"),
    "refrig_work":     (30, 80, "ASSUME", "cap tube, drier, brazing, charge, leak test"),
    "psu":             (20, 40, "ASSUME", "AC/DC 24 V 150 W for grid charging"),
    # Passive thermal hardware
    "lid_enclosure":   (60, 180, "ASSUME", "insulated replacement lid, small batch (EPS/PU + HDPE skin)"),
    "cassette_box":    (35, 90, "ASSUME", "insulated passive cassette for packs (no evaporator)"),
    "wax_actuator":    (25, 65, "RETAIL", "greenhouse vent-opener cylinder $25 (Grandio) to ~$65 (Bayliss); set-point must be re-specified for ~6 C"),
    "flap_frame":      (8, 20, "ASSUME", "damper flap, hinge, seal"),
    "freeze_guard":    (5, 25, "ASSUME", "bimetal or low-melting wax element closing vent if return air < +2 C; needs development"),
    "duct_diffuser":   (8, 25, "ASSUME", "downcomer + perforated diffuser"),
    "baffle_kit":      (10, 30, "ASSUME", "corrugated PP / 10 mm foam baffle + clips holding packs on evaporator walls"),
    "controller_2ch":  (12, 60, "ASSUME", "two-probe thermostat (generic to medical-grade) + relay"),
    "water_pack":      (0.4, 2.5, "ASSUME", "0.6 L HDPE pack: bulk bottle to PQS water pack (PQS 0.6 L price not found)"),
    "logger_30dtr":    (22.5, 22.5, "UNICEF", "LogTag Vaxtag 30DTR, Supply Catalogue (often already present)"),
    # Installation (labour, local)
    "install_refrig":  (40, 120, "ASSUME", "refrigeration technician, 2-4 h + travel"),
    "install_simple":  (10, 40, "ASSUME", "health worker / general technician, <1 h"),
    # Battery backup
    "lfp_100ah":       (250, 540, "RETAIL", "12.8 V 100 Ah LFP (1.28 kWh); $540 Mach1 listing; low end = marketplace, unverified"),
    "inverter_1200":   (120, 300, "ASSUME", "1,000-1,200 W pure-sine (600 W units cannot start compressors, per sellers)"),
    "charger":         (40, 80, "ASSUME", "mains LFP charger or charge controller"),
}
LOGISTICS = (1.15, 1.35)   # ASSUME shipping, duty, distributor margin on hardware


def line(key, qty=1, necessary=True, note=""):
    lo, hi, src, desc = P[key]
    return dict(key=key, qty=qty, lo=lo * qty, hi=hi * qty, src=src, desc=desc, necessary=necessary, note=note)


# --------------------------------------------------------------------------- thermal sizing
def ext_store(host, hours, T=43.0):
    """External store (lid/cassette): cabinet load + module shell loss (0.30 W/K)."""
    _, kwh, kg, _ = tm.size_store(host, hours, T, "ice")
    return kwh, kg


def int_store(host, hours, T=43.0):
    """In-cabinet lining: no module shell; baffle conduction keeps the load = cabinet load."""
    kwh = tm.mean_load(host, T) * hours / 1000
    return kwh, kwh * 3.6e6 / (tm.L_ICE * 0.85)


def packs(kg):
    return math.ceil(kg / PACK_L)


# --------------------------------------------------------------------------- architectures
def arch_A0(hours):
    kwh, kg = ext_store(H2, hours)
    n = packs(kg)
    bom = [line("dc_compressor"), line("condenser_fan"), line("evaporator"), line("refrig_work"), line("psu"),
           line("lid_enclosure"), line("wax_actuator"), line("flap_frame"), line("duct_diffuser"),
           line("water_pack", n), line("logger_30dtr", necessary=False, note="existing in most PQS sites"),
           line("install_refrig")]
    return dict(name="A0 Self-charging TBM-L (as specified)", kwh=kwh, kg=kg, packs=n, bom=bom,
                recharge="dedicated 100 W_th: 8 h (24 h tier) / 23 h (72 h tier) at 43 C",
                safety="charge stops at -1 C; min return air +0.7 to +1.7 C (model); F2 open")


def arch_A1(hours):
    """Passive lid cassette; packs frozen in an existing ice-pack freezer; two pack sets rotate."""
    kwh, kg = ext_store(H2, hours)
    n = packs(kg)
    bom = [line("lid_enclosure", note="no evaporator; simpler than A0 lid"),
           line("wax_actuator"), line("flap_frame"), line("freeze_guard", note="mandatory: packs leave freezer at -18 C"),
           line("duct_diffuser"), line("water_pack", 2 * n, note="two sets: one in service, one freezing"),
           line("logger_30dtr", necessary=False, note="existing"), line("install_simple")]
    return dict(name="A1 Passive cassette lid + existing freezer (shared charging)", kwh=kwh, kg=kg, packs=n, bom=bom,
                recharge=f"needs {kg:.0f} kg/day of freezer capacity after an outage; manual swap",
                safety="freezer packs at -18 C: conditioning to 0 C or a validated freeze guard is mandatory")


def arch_A2(hours, host=H2):
    """Retrofit ice-lining: packs held against the host's own evaporator walls behind a baffle."""
    kwh, kg = int_store(host, hours)
    n = packs(kg)
    bom = [line("water_pack", n), line("baffle_kit"),
           line("controller_2ch", note="charge on pack probe; cabinet low-limit +3 C"),
           line("logger_30dtr", necessary=False, note="existing"), line("install_simple")]
    return dict(name="A2 In-cabinet retrofit ice-lining (host compressor charges)", kwh=kwh, kg=kg, packs=n, bom=bom,
                recharge=host_recharge(host, kwh), safety="low-ambient overcooling and baffle sizing unproven")


def host_recharge(host, kwh, T=(32, 43)):
    out = []
    for Ta in T:
        spare = host["Q_comp"] * max(0.5, 1 - 0.01 * (Ta - 32)) - tm.mean_load(host, Ta)
        out.append(f"{kwh*1000/spare:.0f} h at {Ta} C (spare {spare:.0f} W_th)" if spare > 0 else f"none at {Ta} C")
    return "host compressor: " + "; ".join(out)


def battery(hours, host=H2, T=43.0):
    cop = tm.carnot_cop(host["T_evap"], T, tm.MODULE["dT_cond"], host["eta"])
    e_use = (tm.mean_load(host, T) / cop + 8.0) * hours / 1000 / 0.90   # 8 W inverter idle (mid), 90% inverter
    n_bat = math.ceil(e_use / (1.28 * 0.90))                             # 90% usable LFP
    bom = [line("lfp_100ah", n_bat), line("inverter_1200"), line("charger"), line("install_simple")]
    return dict(name="B  Li-ion (LFP) + inverter running the host", kwh=e_use, kg=None, packs=None, bom=bom,
                recharge="charger-limited, typically a few hours", safety="no added freeze risk",
                n_bat=n_bat)


# --------------------------------------------------------------------------- reporting
def total(a, include_optional=False):
    lo = sum(l["lo"] for l in a["bom"] if l["necessary"] or include_optional)
    hi = sum(l["hi"] for l in a["bom"] if l["necessary"] or include_optional)
    hw_lo = sum(l["lo"] for l in a["bom"] if (l["necessary"] or include_optional) and not l["key"].startswith("install"))
    hw_hi = sum(l["hi"] for l in a["bom"] if (l["necessary"] or include_optional) and not l["key"].startswith("install"))
    return lo + hw_lo * (LOGISTICS[0] - 1), hi + hw_hi * (LOGISTICS[1] - 1)


def print_bom(a, hours):
    print(f"\n--- {a['name']} | {hours} h tier ---")
    if a.get("kg"):
        print(f"store {a['kwh']:.2f} kWh_th = {a['kg']:.1f} kg ice = {a['packs']} packs "
              f"({PACK_KWH:.3f} kWh_th each)")
    elif a.get("n_bat"):
        print(f"battery energy needed {a['kwh']:.2f} kWh_e -> {a['n_bat']} x 1.28 kWh LFP")
    print(f"{'item':16s} {'qty':>4s} {'low $':>8s} {'high $':>8s} {'src':7s} {'need':5s} note")
    for l in a["bom"]:
        print(f"{l['key']:16s} {l['qty']:4d} {l['lo']:8.0f} {l['hi']:8.0f} {l['src']:7s} "
              f"{'yes' if l['necessary'] else 'opt':5s} {l['note'] or l['desc']}")
    lo, hi = total(a)
    print(f"{'INSTALLED (excl. optional, incl. logistics x' + str(LOGISTICS) + ')':60s} ${lo:,.0f} - ${hi:,.0f}")
    print(f"recharge: {a['recharge']}")
    print(f"safety:   {a['safety']}")


def freeze_check():
    print("\n=== Freeze check: freezer-charged cassette (A1) without conditioning ===")
    eps = tm.MODULE["eps"]
    for Tp in (-18, -10, -5, -1, 0):
        Tout = 6.5 - eps * (6.5 - Tp)
        print(f"store {Tp:4d} C -> air returned to cabinet when damper opens at +6.5 C: {Tout:+5.1f} C "
              f"{'UNSAFE' if Tout < 1 else 'ok'}")
    sens = tm.CP_ICE * 18 / tm.L_ICE
    print(f"sensible cold below 0 C from -18 C ice = {sens*100:.0f}% of its latent heat")
    q = 5 * 0.06 * 35          # h=5 W/m2K, 0.06 m2 pack surface, 35 K to 30 C room
    t = 0.6 * tm.CP_ICE * 18 / q / 60
    print(f"conditioning one 0.6 L pack from -18 to 0 C in 30 C still air: ~{t:.0f} min (h=5 W/m2K, ASSUME)")


def a2_lining_check():
    print("\n=== A2 lining check: cabinet temperature floor while ice is at 0 C ===")
    print("Cabinet cooled only through the baffle: Tc = 0 + Q_cab / UA_baffle; discharge needs UA_baffle >= Q_cab/5 K")
    for host, nm in ((H2, "H2"), (H1, "H1")):
        ua = tm.mean_load(host, 43) / 5.0
        for Ta in (43, 32, 25, 15):
            Tc = tm.mean_load(host, Ta) / ua
            print(f"  {nm} UA_baffle {ua:4.1f} W/K, ambient {Ta:2d} C -> cabinet {Tc:4.1f} C "
                  f"{'<- below +2 C: needs low-ambient control' if Tc < 2 else ''}")
    print("Volume taken by the lining (packs + ~25% for baffle/rack):")
    for hours in (24, 72):
        for host, nm, vol in ((H2, "H2", 100), (H1, "H1", 150)):
            kwh, kg = int_store(host, hours)
            v = kg / 1.0 * 1.25
            print(f"  {nm} {hours} h: {kg:4.1f} kg ice, ~{v:4.0f} L = {100*v/vol:3.0f}% of a {vol} L cabinet")


def benchmarks():
    print("\n=== Benchmarks (UNICEF FCA unit prices, excl. installation and options) ===")
    rows = [
        ("PQS mains fridge (ILR/long-holdover class) 30-60 L, Haier HBC-79", 1205, 1320, "USD", "2026"),
        ("PQS mains fridge 60-120 L, Godrej GHR 120 AC", 1615, 1715, "USD", "2026"),
        ("PQS mains fridge 60-120 L, ZK Meiling YC-125EW", 1350, 1650, "USD", "2026"),
        ("PQS mains fridge 60-120 L, Haier HBC-120", 2542, 2657, "USD", "2026"),
        ("PQS mains fridge 60-120 L, Haier HBC-80", 768, 943, "USD", "2025"),
        ("Sure Chill GVR 99 Lite (mains, 60-120 L)", 1100, 1295, "USD", "2024"),
        ("SDD fridge <60 L, Aucma CFD-50 SDD", 2725, 2875, "USD", "2026"),
        ("SDD fridge 60-120 L, Haier HTC-120", 3937, 4417, "USD", "2026"),
        ("SDD fridge >=120 L, Haier HTC-240", 4349, 4829, "USD", "2026"),
        ("Long-range cold box 15-25 L (AOV/APEX/Blow Kings/Nilkamal)", 96, 128, "USD", "2026"),
        ("Freeze-preventive long-range cold box 15-25 L (Qingdao LEFF)", 205, 239, "USD", "2026"),
        ("Vaccine carrier, freeze-free 1-2 L", 19, 45, "USD", "2026"),
        ("30-day temperature recorder (LogTag Vaxtag)", 22.5, 22.5, "USD", "catalogue"),
    ]
    for r in rows:
        print(f"  {r[0]:64s} ${r[1]:>7,.0f} - ${r[2]:>7,.0f}  ({r[4]})")


if __name__ == "__main__":
    print("Cost re-evaluation. Prices: UNICEF (sourced), RETAIL (single web listing), ASSUME (to quote).")
    print(f"Water pack: {PACK_L} L, {PACK_KWH:.3f} kWh_th usable each. Logistics/margin on hardware x{LOGISTICS}.")
    results = {}
    for hours in (24, 72):
        for fn in (arch_A0, arch_A1, arch_A2, battery):
            a = fn(hours)
            print_bom(a, hours)
            results[(a["name"][:2], hours)] = total(a)
    a = arch_A2(24, H1)
    print_bom(dict(a, name=a["name"] + " on H1 domestic"), 24)
    freeze_check()
    a2_lining_check()
    benchmarks()
    print("\n=== Summary: installed cost range (necessary items only) ===")
    for (k, h), (lo, hi) in sorted(results.items()):
        flag = "meets <$200" if hi <= 200 else ("can meet <$200 at low end" if lo <= 200 else "cannot meet <$200")
        print(f"  {k} {h:3d} h: ${lo:,.0f} - ${hi:,.0f}   {flag}")
