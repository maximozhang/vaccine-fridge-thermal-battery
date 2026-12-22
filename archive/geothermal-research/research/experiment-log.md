# Experiment log

## E001: order-of-magnitude bounds (2026-11-23)

- **Script:** `research/models/bounds.py`. Output is saved in `research/models/bounds_output.txt`.
- **Type:** back-of-envelope. Every input is an assumption, and no plant data are used.
- **Assumptions:**
  - 20 MW_e net plant.
  - Net efficiency 10–13% on heat input.
  - Parasitics 15–30% of gross.
  - The store carries 20–40% of rejection for 4–8 h.
  - Chilled water ΔT 5–15 K.
  - Sky cooling 40–100 W/m² over a 10 h night.
  - 800–1,500 hot h/yr.
  - Aquifer heat capacity 2.5–3.0 MJ/m³·K.
- **Checks:**
  - Chilled water at 10 K gives 11.63 kWh_th/m³, and ice gives 85.1 kWh_th/m³.
  - Q_in = P_gross + Q_rej holds.
  - ΔT = 0 gives 0.
- **Outputs:**
  - Q_rej 125–176 MW_th (central 142).
  - Daily store 100–565 MWh_th (central 255), which is ~22,000 m³ of chilled water at 10 K or ~3,000 m³ of ice.
  - Sky panels: 26–64 ha for the full store, 5–13 ha for 20% of it.
  - Seasonal cold 23–85 GWh_th (central 43), which is ~0.5 M m³ of ice or 4–8 M m³ of aquifer.
- **Interpretation:**
  - Every storage option is large because the plant rejects about 7× its net output.
  - The decisive missing number is the recovery ratio R (kWh_e per kWh_th, gate G0 in `hypotheses.md`). It isn't computed yet.
  - H3 is limited by area to a top-off role.
- **Limitations:**
  - No cycle model and no weather.
  - Parasitics are not treated as functions of ambient temperature.
  - Ice packing and melt losses are ignored.

## E002: recovery ratio from a simple isobutane cycle (2026-11-23)

- **Script:** `research/models/orc_sensitivity.py`. Output is in `orc_sensitivity_output.txt`.
- **Type:** simple-cycle model; all inputs are assumptions.
- **Assumptions:**
  - Saturated vapor at 110 °C evaporating.
  - Turbine efficiency 0.85, pump efficiency 0.75.
  - Fixed heat input.
  - No fan or brine-pump parasitics.
  - No off-design turbine behavior.
- **Check:** the energy balance closes at each condensing temperature.
- **Outputs:**
  - Cycle efficiency falls from 13.1% at 30 °C condensing to 10.0% at 50 °C, about 1.5% of output per K.
  - Condensing at 30 °C instead of 50 °C gives 31% more output.
  - **R ≈ 0.036 kWh_e per kWh_th dumped into the store.**
- **Break-even (conversation calc):**
  - Value per kWh_th of capacity per year = hot days × R × price.
  - With 100–150 days, $0.10–0.30/kWh_e, 20 years at 7%, installed storage must cost about **$4–17 per kWh_th**.
- **Interpretation:**
  - Speculation C22 ("a few percent") is roughly confirmed.
  - Storage must be very cheap per kWh_th. The metric to optimize is kWh_e of net output per dollar.
- **Limitations:**
  - No ACC fan savings (would raise R somewhat).
  - Brine-side pinch, off-design turbine behavior and real plant curves are all missing.

## E003: first bounds on every water-free "decoupling" route (2026-11-23)

- **Type:** desk arithmetic. Inputs are assumptions. The duty carried is 30% of the central
  142 MW_th, about 43 MW_th.
- **Real-time physics:** with dry cooling, T_cond = T_dry-bulb + approach, so dT_cond/dT_amb ≈ 1.
  Hardware can shrink the approach but cannot change that slope. Changing the slope needs a sink from another
  time or place.
- **Borehole field as the sink:** 532–1,420 km of borehole at 30–80 W/m [A]. **Rejected.**
- **ATES as the sink:** 24–73 well doublets at 50–150 m³/h and 10 K. Conditional on the aquifer (kept in H1).
- **Real-time chiller boost:** net gain needs COP > 1/R = 28. The Carnot COP for a 20 K lift at 30 °C is
  15. **Rejected on thermodynamics.**
- **Time-shifted chiller (charge at night):** peak/off-peak price ratio must exceed 3.5–9.3 for COP 8–3,
  before storage cost. Conditional.
- **Cheap pit store (Danish-style lined pit, cost [A], needs source):** €25–40/m³ gives €2.2–3.4/kWh_th for volume
  only. That is inside the $4–17/kWh_th break-even (E002) before heat-exchanger, charging and land costs. **New H5.**
- **Hidden cost of any night-charged store:** the charging dry cooler must handle 25.5 MW_th, 18% of plant
  rejection, at a tight approach. The decisive comparison is the same coolers used as storage versus bolted
  onto the ACC to help every hour.

## E004: partial-duty store in parallel with the existing ACC (2026-11-23)

- **Script:** `research/models/partial_duty.py`. Output is in `partial_duty_output.txt`.
- **Prompt:** an external review (pasted by the user) suggested that letting the ACC keep
  rejecting heat and storing only part of the duty might "dramatically reduce" storage.
- **Assumptions [A]:**
  - 100 MW_th heat input, 40 °C air, store water supplied at 20 °C.
  - The ACC alone reaches Tc = 50 °C (conductance 9 MW_th/K).
  - Store heat-exchanger effectiveness 0.8; 6 h discharge.
  - Cycle efficiency is a linear fit to E002.
- **Check:** the energy balance closes at every point.
- **Outputs:**
  - While Tc stays above ambient, **R is constant at 0.0175 kWh_e/kWh_th, half the full-load
    value.** R rises to 0.032–0.041 only when Tc goes below ambient, where the ACC is bypassed.
  - Electricity per m³ of store water cycled is 0.47 at small duty versus 0.27–0.36 at full duty.
    The ~30% gain comes from a warmer return (water ΔT 22 K versus 6–10 K), not from a better R.
  - Storage volume scales roughly with the output gained. There is no free lunch.
- **General rule (model, linear ACC):** for any supplement in parallel with the ACC while Tc > T_amb,
  R ≈ (dW/dTc) / G_acc, where G_acc is the ACC's conductance. Each MW_th removed lowers Tc by 1/G_acc,
  because it displaces heat the ACC would have rejected for free. Deluge cooling obeys the same rule.
- **Implications:**
  - (a) Plants with a small or degraded ACC conductance benefit most (links to H4).
  - (b) Evaporation uses a fixed ~1.47 kg of water per kWh_th, so water per kWh_e ≈ 1.47/R. That is
    ~85 L/kWh_e at R = 0.0172 [M; compare against NREL deluge data].
  - (c) Per m³ of store, 0.35–0.47 kWh_e per cycle × 100–150 cycles × $0.10–0.30 × 10.6
    (20 yr, 7%) gives a present value of about **$37–224 per m³** installed, including heat exchanger
    and charging.
- **Limitations:**
  - Linear ACC model with fixed fans; no fan-speed control.
  - Store treated as a fully mixed supply at 20 °C; no stratification.
  - No night-charging model.

## E005: Option A, a price-dispatched supplemental cold store, against incumbents (2026-11-23)

- **Script:** `research/models/option_a_hybrid.py`. Outputs:
  - `option_a_hybrid_output.txt` (central costs, cooler fan speed 0.7)
  - `option_a_optimistic_output.txt`
  - `option_a_itd_output.txt` (ITD 15 and 25 K)
- **Measured inputs (public data, not plant data):**
  - KNFL Fallon NV 2024 hourly ASOS from the Iowa Environmental Mesonet. Coverage is 93.8%;
    the gaps are linearly interpolated. Wet-bulb comes from CoolProp HAPropsSI at 88 kPa.
    File: `research/data/asos_NFL_2024.csv`.
  - CAISO OASIS day-ahead LMP at TH_SP15_GEN-APND for 2024, with 99.9% coverage. File:
    `research/data/caiso/`. Mean $32.7/MWh, p95 $65, max $614, min −$67.
  - **SP15 is a proxy for time-varying price exposure.** NV binary plants sell at a flat
    ~$69–86 (C53), modeled as flat $75.
- **Assumptions [A]:**
  - **Plant:** 150 MW_th fixed heat input. Isobutane at 110 °C evaporating (CoolProp cubic fit).
  - **ACC:** ITD 20 K at full fans, NTU 1.8 (air rise ≈ 0.84 × ITD, matching NREL 48765
    Fig. 3). Fan 0.30 MW_e per MW/K at full speed, with the fan speed optimised hourly.
  - **Turbine cap** at Tc = 30 °C.
  - **Store:** two-zone stratified, 5 h discharge, HX effectiveness 0.8 and UA = 1.61 C_w.
    Coolers have ε 0.6 at full speed. Pump head 20 m (10 m optimistic). Standing loss 1%/day.
  - **Dispatch:** perfect day-ahead foresight. Discharge runs 10:00–22:00 PST only when value
    exceeds the recharge cost.
  - **Costs:**
    - Coolers and ACC bays $2.0M per MW/K (C52), $1.2M optimistic.
    - Pit $50/m³ (C51), $25 optimistic.
    - Supplementary condenser $0.3M per MW/K of UA, $0.15M optimistic.
    - Deluge capex $0.1M plus $30k/yr O&M (C48, C50), water $0.5/m³.
    - Annualised at 7%, 20 yr, plus 2% O&M.
- **Checks:**
  - The energy balance closes.
  - A zero-size supplement gives zero gain.
  - The hot-hour derate is 244 kW_e/K, inside NREL 48765's 198–254 kW/K.
  - Jul/Jan net is 72% of January, i.e. a 28% derate, weaker than NREL's ~50%. This plant is
    milder than NREL's because it is capped in winter.
- **Outputs:**

| Option | Net MWh_e/yr | LCOE, central ($/MWh_e) | LCOE, optimistic ($/MWh_e) | Water |
|---|---|---|---|---|
| Deluge (eff 0.3–0.6, ≤1,000–2,000 h) | 1,070–3,490 | 45–71 | — | 69–229 km³/yr, 52–87 L/kWh_e (NREL: ~21–29) |
| Added ACC bays (+1, +2, +4 MW/K) | 3,140–9,190 | 73–100 | 44–60 | none |
| Store, 27 configurations | 590–4,540 | 229–1,956 | 95–720 | none |

  - **Store recovery:** R on discharge is 0.024–0.031, but the night-charging fans and pumps
    cancel 40–70% of it (C57).
  - **The store never beats bays** at matched cooler conductance (C59). The best store
    (optimistic, 10k m³, shared coolers) makes 2,419 MWh for $2.0M. Bays +1 MW/K make
    3,136 MWh for $1.2M.
  - **Price-optimised dispatch versus temperature-ranked dispatch:**
    - The captured SP15 price rises from ~$40 to $55–113/MWh, and the firm MW in the top-100
      price hours doubles.
    - Revenue gains only ~$15–40k/yr, against $0.15–1.7M/yr of annual loss.
  - **Temperature-ranked dispatch** sometimes discharges into negative-price hours (C58).
  - **Capacity value:** firm MW in the top-100 price hours is 0.3–1.3 MW for the store and
    0.5–1.0 MW for deluge. Closing the store's gap needs ~$700–1,500/kW-yr.
  - **Sensitivity to ITD:**
    - A smaller ACC (ITD 25 K) raises the value of every supplement: store LCOE $218–478,
      bays $65, deluge $37–62.
    - A larger ACC (ITD 15 K) lowers it.
    - The ranking is unchanged.
- **Interpretation:**
  - Option A is dominated. The time shift costs a second heat-exchanger crossing plus night
    coolers working at a smaller ΔT than the ACC sees by day.
  - Price selectivity concentrates value but cannot create it.
  - Water-free bays sit near break-even with flat PPAs, at $44–100 versus $69–86/MWh. That
    suggests existing ACCs are sized near their economic optimum.
- **Limitations:**
  - One site and one year.
  - Assumed plant: R for an NREL-like 158 °C plant is ~2× ours. That scales every option, so
    the ranking should hold, but this is untested.
  - No off-design turbine model, and no brine-side pinch.
  - Perfect foresight, which flatters the store.
  - Deluge water intensity is 2–3× NREL's.
  - Deluge corrosion is not costed.

## E006: Pass 001, brine heat-input time shifting (2026-11-23)

- **Script:** `research/models/pass001_brine_shift.py`. Outputs:
  - `pass001_output.txt`
  - `pass001_sensitivity_output.txt`
- **Rejection criterion, fixed before running:** reject if the gain over B2 (hourly turn-down)
  is below 1% of annual net, inside the declared ranges, or if crossing 1% needs f_max above 1.2.
- **Measured inputs:** the E005 plant, with KNFL 2024 weather and SP15 2024 prices.
- **Assumptions:** see `pass-001.md` §4.
- **Results:**
  - Seasonal shift: +0.39 to 0.72% over B2, worth $38–75k/yr at $75/MWh.
  - Diurnal shift: +0.03 to 0.32%.
  - Stacking every optimistic assumption gives ~1.0%.
  - Turbine-cap sensitivity: +0.34 to 0.60%.
  - Marginal net output per extra MWh_th of brine heat on hot hours: 0.007–0.038.
  - **Verdict: rejected.**
- **Side check against measured plant data (EIA-923, C60):**
  - Real NV plants show summer/winter ratios of 0.40–0.67. The model plant shows 0.66–0.78.
  - So the model plant is too mild, and every earlier absolute value is likely understated.
