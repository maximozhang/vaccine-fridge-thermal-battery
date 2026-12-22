# Pass 001: challenge the framing, screen three hypotheses, test one

**Date:** 2026-11-23. **Scope:** one exploratory pass. **Inputs used:**
- the earlier `research/` files, including E005 and the Option A report (`option-a-report.md`)
- full texts of NREL 48765, 58024 and 32394, read by an agent (C46–C50)
- two new agent searches this pass: prior art (§2) and EIA monthly plant data (§1, A3)

**Tags:** [F] sourced fact · [M] model result · [A] assumption · [S] speculation.

---

## 1. Challenge the framing: three assumptions

### A1. Fixed heat input: brine heat must be converted the hour it arrives
- **Where it sits:** implicit in every model so far (E002–E005). The brief's §1 "physics
  consequence" lists four routes (time-shifted cold, place, sky, hardware). All four act on the
  **cold side**.
- **What it hides:** the **hot side** can also be shifted in time. The wellfield or reservoir,
  or a hot tank, could hold back brine when the plant converts it poorly or is turbine-capped,
  and release it later.
- **Why it might matter:** a hot-side shift has none of the night-charging fan parasitic that
  killed cold storage (C57). Brine also has ~4× the energy density per m³ of a cold store
  (≈80 K swing versus ≈20 K).
- **Verdict:** this is the assumption most likely to conceal an opportunity. **Tested in §4.**

### A2. The value is hot-hour kWh_e (time-varying prices)
- **Where it sits:** the brief's team priority "recover temperature-dependent losses" and
  Option A both take this as given.
- **Evidence:**
  - The one Nevada PPA read pays a flat $69.00/MWh, has no time-of-delivery factor, and
    carries a shortfall test on 2-year deliveries [F, C53].
  - Nevada geothermal contracts average $74/MWh flat [F, C53].
- **Consequence:**
  - Under these contracts the value is **annual energy**, not hot-hour energy.
  - Hourly price optimisation is worth about zero (E005).
  - Seasonal strategies, which the brief never considered, would count fully.
- **What this assumption wrongly did:** it **inflated** diurnal storage ideas and
  **eliminated** seasonal or annual-energy ideas without testing them.

### A3. "Output falls >50% above ~30 °C" is an established, measured fact
- **What the sources actually say:**
  - The statement is a **model** result (NREL 58024 Exec. Summary p.3; 48765 p.4) [F, C46, C47].
  - The only measured figure found is a ~60% Nov–Aug drop at a **250 kW** test unit, from daily
    averages (48765 p.59) [F].
  - Our model plant gives a 22–34% Jul/Jan drop [M].
- **Correction:** a "winter-to-summer" ratio mixes two different things.
  - A **summer loss**, which is limited by the ACC.
  - A **winter cap** set by the turbine or generator. When winter output is flat at nameplate,
    part of the apparent derate is equipment sizing, not hot-weather loss.
- **Measured plant data:** EIA-923 monthly net generation for 2023–2025 at 16 Nevada binary
  plants, saved in `research/data/nv_geo_monthly_netgen_eia923_2023_2025.csv` [F].
  - **Summer is far worse than our model.** The worst summer month runs 0.34–0.81 of the
    Jan/Feb level, typically 0.40–0.67. For example: McGinness Hills 0.63–0.67, Tungsten
    Mountain 0.48–0.56, Don A. Campbell 0.35–0.47. Our model plant gives 0.66–0.78, depending on design air.
  - **Most real plants lose 1.5–2.5× more, relative to winter, than the ACC physics we
    modeled.**
  - **Winter is mostly not at nameplate.** Winter output is 0.27–0.80 of nameplate. Only
    Steamboat Hills, North Valley, San Emidio and Don A. Campbell 1 come near it.
  - The winter plateau looks set by the brine resource or by the brine exit-temperature
    (silica) limit. Stillwater, for example, throttles its inlet guide vanes and fans in cold
    weather to hold the exit temperature (INL/CON-15-34926 p.897).
  - **Confounders:** reservoir decline of 6–11%/yr at several plants, outages, and EIA-860's
    missing cooling-type data. Air cooling is confirmed from text actually read only for Soda
    Lake 3.
- **Correction:**
  - The derate is **real and larger** than modeled. It is **not** mainly a winter generator cap.
  - The gap between measured and modeled derate is unexplained. It is either missing physics
    in our plant model, or a loss we could address (H4: fans at their limit, recirculation,
    injection limits).

### Arithmetic checks on the brief
- **§5 exergy figure:** 313/293 − 1 = 6.8% ✓.
- **§6 sizing figures:** consistent with E001 ✓.
- **E002 break-even of $4–17/kWh_th: wrong.** It ignored charging parasitics. E005 corrects it
  to $0.4–4/kWh_th.
- **§1 route list: incomplete.** It is missing hot-side time shifting (A1).

## 2. Closest prior art for these assumptions
This section separates what was tested from what was modeled.

### Measured
- **Stillwater hybrid (Fallon NV)** [F, full text; INL/CON-15-34926, GRC Trans. 39 (2015)
  pp.891–900]:
  - The 17 MW_th trough field's optics were measured about 9% below vendor figures (p.895).
  - The plant model matched operating data within ±2% (pp.895–896).
  - Measured MWh_e gained per MWh_th of solar heat is **not public**; the plant data is
    proprietary.
- **The Geysers, dry steam** [F, CEC-500-2023-042, PDF p.49]: a measured 40% flow cut gave
  about 0.5 MPa and a few °C of change.
- **Fervo Project Red, EGS** [F, blog 2026-04-13]: 5 cycles of 12 h charge / 12 h discharge.
  No pressure, flow or efficiency numbers were published.
- **Fenton Hill, EGS** [F, cited in Ricks 2022 §1]: production was throttled, then
  over-produced.
- **Hydrothermal throttle-then-overproduce:** no measured case found.

### Modeled
- **Stillwater marginal efficiency** [F, INL/EXT-15-37307, Figs. 18–19]: the marginal
  efficiency of added *higher-temperature* solar heat is **~12–13%** across −10 to 40 °C ambient.
  It falls as more heat is added (≈14% annual at +10% heat, ≈11% at +50%). Solar is viable only
  if the field costs below ~$100–150/m², and storing the solar heat is "not warranted".
- **Fixed annual brine, optimised operation (Ghasemi et al. 2013, ESCAPE-23)** [F, snippet
  only]: optimised operation beat fixed flow by +3.7% revenue. It used "higher flow rate … in
  the low and moderate ambient temperatures and no operation of the plant in the hot hours". That
  is the **opposite of HB1's direction**.
- **Casa Diablo, pumped binary** [F, CEC-500-2023-042 PDF p.32]: throttling to ~40% gave
  insignificant reservoir swings. Plant flexibility does not depend on hydrothermal wells being
  unable to throttle.
- **Hot-brine surface tank** [F, Aljubran et al. SGW 2023 p.9]: the optimiser dropped it
  because it "still require[s] excess turbine capacity".
- **Turbine overload** [F, Ricks 2022, citing Hu 2015]: only about +10% flow at small efficiency
  loss.
- **Demonstrated limitation, not merely suspected** [F, GETEM Vol. I §5.7]:
  - Some plants' summer output is limited "by their ability to inject fluid", not by the ACC.
  - Production-pump parasitic is a large share: mean ~21%, range 2–60% [F, snippet].

### What this means for HB1
- **Premise contradicted:** the winter limit appears to be brine exit temperature, not a
  turbine cap.
- **Optimal direction already published:** prior work found the optimal shift runs toward
  **cool** hours, the opposite of HB1.
- **Summer over-production can be injection-limited.**

## 3. Hypotheses (at most three)

### HB1: shift the heat input in time via the wellfield, at constant annual extraction
- **Bottleneck:**
  - In winter and on cold nights the turbine is capped (27% of hours in the model), so marginal
    brine is worth about zero.
  - In summer the generator has spare capacity.
- **Mechanism:** produce less brine in capped or poor-conversion hours and more in hours with
  generator headroom. Annual extraction stays fixed, so the reservoir acts as the buffer. No new
  heat exchangers and no charging fans.
- **Closest prior art:** flexible or load-following geothermal and in-reservoir storage (§2).
  Their aim is price dispatch.
- **Difference:** the aim here is **conversion-efficiency and cap arbitrage under flat
  pricing**. Flexible geothermal chases prices.
- **Why it could help:** zero charging parasitic, ~zero capex if pumps have headroom, and no water.
- **Strongest reason to fail:** on hot hours the plant is ACC-saturated. Extra heat then raises
  Tc for all the heat already flowing, while pumping power grows faster than flow. The marginal
  kWh_e per kWh_th is therefore small exactly when it is needed.

### HB2: solar-thermal heat boosting in summer (raise brine temperature or heat input)
- **Bottleneck:** the same summer generator headroom.
- **Mechanism:** a solar field adds high-temperature heat on sunny, hot hours.
- **Closest prior art:** the Enel Stillwater geothermal-solar hybrid in Fallon, NV (§2).
- **Difference:** none material yet. It is the same mechanism.
- **Bound [M]:** derived from the Stillwater numbers in §2. My first-draft bound used 0.06–0.09
  and is **withdrawn**, because sourced prior art shows ~0.12.
  - 25,280 m² × ~$250/m² all-in ≈ $6.3M.
  - Heat delivered: 35,500–40,700 MWh_th/yr × 0.12 ≈ 4,300–4,900 MWh_e/yr.
  - At 11.4%/yr capital recovery that is **≈$150/MWh_e**.
  - Utility PV at an assumed ~$1.2/W_ac [A, needs source] and ~27% capacity factor costs
    ~$55–65/MWh_e.
- **Strongest reason to fail:** PV beside the plant beats it by ~2–3×. The mechanism is already
  built (Stillwater), and that operator also added PV.
- **Screened out without a new model.** Status: rejected as dominated, and not novel.

### HB3: recover the existing ACC's real-world deficit (H4, carried over)
- **Bottleneck:** possible hot or windy-day underperformance against design, from
  recirculation, wind, fouling, or fans at their limit.
- **Mechanism:** air-side fixes. No storage.
- **Bound [M]:**
  - At 244 kW_e/K (E005), a 2 K deficit over ~2,000 warm hours is ≈1 GWh/yr, about $70k/yr.
  - A 5 K deficit is about $180k/yr.
  - Break-even capex is $0.6–1.6M.
- **Strongest reason to fail:** the deficit may be under 1 K, or already fixed with wind screens.
- **Not chosen:** testing it needs plant data. Nothing local can test it.

**Chosen for testing:** HB1. It has the largest possible impact (it attacks the parasitic that
killed every cold-side idea) and can be tested cheaply with the existing hourly model.

## 4. Test of HB1

### Rejection criterion, fixed before running
Reject HB1 if either holds:
- The gain over the fair baseline B2 (hourly turn-down only, no transfer) is **under 1% of
  annual net energy**, across f_max ≤ 1.2, pump parasitic 5–10% of the gross cap, pump
  exponent 2–3, brine-HX NTU 2.5 and turbine off-design K 0.5.
- Exceeding 1% requires f_max above 1.2.

### Model
`research/models/pass001_brine_shift.py`, which reuses the E005 plant.
- **Inputs:**
  - Measured: KNFL 2024 weather and SP15 2024 prices.
  - Assumed [A]:
    - **Brine HX:** fixed UA, so heat saturates with flow: Q(1.2) = 1.144·Q_nom.
    - **Pumps:** P = share·W_cap·f^n.
    - **Turbine off-design penalty:** 1 − K(f−1)².
    - **Fans:** optimised hourly.
- **Optimiser:** perfect foresight with a Lagrange multiplier on extraction, so the result is
  an **upper bound**.
- **Checks:** the energy balance is inherited from E005. At f = 1 the model reproduces B1. B2 is
  never below B1.

### Results [M]

| Case | Gain vs B1 | Gain vs B2 | $/yr vs B2 at flat $75 |
|---|---|---|---|
| B2: turn down when capped, no transfer | +0.01 to +0.86% | — | — |
| **Seasonal shift, declared ranges** | +0.76 to +0.88% | **+0.39 to +0.72%** | $38–75k |
| Seasonal, all optimistic at once (pump 5%, n = 2, K 0.2, NTU 4) | +1.04 to +1.14% | +0.98 to +1.04% | ~$103k |
| Diurnal shift (daily mean f = 1) | +0.37 to +0.43% | +0.03 to +0.32% | $3–34k |
| Turbine-cap sensitivity (design air 0–20 °C) | +0.36 to +1.46% | +0.34 to +0.60% | $35–57k |

- **Break-even capex** for any pump or well upgrade that enables the shift is **$0.3–0.9M**.
- **Marginal net per extra MWh_th of brine heat on hot hours is 0.007–0.038 MWh_e.** In capped
  hours it is −0.03 to +0.007, which means pumping costs more than the heat is worth.
- **Where the optimiser sends the brine:** it does not push it into July. It moves it from
  Dec–Feb to the shoulder months (Apr–May, Sep–Oct), because July is ACC-saturated.
- **A side result, not HB1:** with SP15 prices the optimiser chases prices. Net energy drops
  4.3% while revenue rises ~$190k/yr. That is ordinary flexible geothermal (prior art), and it
  is worth nothing under flat Nevada PPAs.

### Verdict on the criterion
**HB1 is rejected.**
- The gain is +0.39–0.72% inside the declared ranges, below the 1% bar.
- It reaches ~1% only when four favourable off-design assumptions are stacked, two of them
  outside the declared ranges.

## 5. Disproof review
- **Could the result be an artifact?** The rejection is robust: it holds across pump, NTU,
  off-design, ITD and design-air ranges. The gain *would* be overstated by perfect foresight
  and by assuming the reservoir tolerates seasonal rate swings of ±20%.
- **Is the baseline unfair?** B2 is generous to the incumbent, since it lets operators turn
  down whenever capped. Against the less generous B1, the gain is still only +0.4–1.5%.
- **Is it already demonstrated?**
  - The **operational optimisation is prior art** (Ghasemi 2013). It points the other way:
    brine goes to cool hours.
  - The **premise is contradicted**: winter is exit-temperature-limited, not turbine-capped
    (Stillwater; EIA winter output is mostly well below nameplate).
  - These are evidence against HB1 independent of our model. My model's result (brine moved
    out of July, toward shoulder months) agrees in direction with Ghasemi.
- **Does the model plant match reality?** No. Its seasonal derate (0.66–0.78) is milder than
  measured (0.40–0.67 typical). A steeper real derate raises the value of *every* option in
  proportion, so it does not rescue HB1 relative to its incumbents.
- **Which missing measurement could reverse it?**
  - A plant whose production pumps are a **small** share of gross (well under 5%) and whose
    turbine passes over 20% extra flow cheaply.
  - A reservoir whose constraint is cumulative extraction (pressure decline) and not the
    instantaneous pump rate.
  - EIA monthly data showing long flat winter plateaus well below the summer generator limit
    would mean more capped hours than modeled. Design air 20 °C still gave only +0.6% vs B2.
- **Structural lesson, stated narrowly (corrected during review):**
  - On hot hours, **cold delivered to the condenser** converts at ~0.025–0.036 kWh_e per
    kWh_th (E004/E005).
  - **Extra brine at the same temperature** converts at only ~0.007–0.038 net of pumping
    (this pass).
  - **Higher-temperature heat converts far better**, ~0.12 (Stillwater model, §2). I first
    over-generalised the low ratio to "any thermal input"; that was wrong.
  - What remains true: low-temperature thermal add-ons on either side are capped by the ACC
    and by pumping.
- **The biggest open question this pass surfaced:**
  - Measured summer losses are 1.5–2.5× what condenser physics alone predicts.
  - If that excess is an addressable loss (fans at their limit, recirculation, injection
    limits), it is the largest prize found so far.
  - It needs no storage.

## 6. Stop
- **Recorded in:** `hypotheses.md` (HB1–HB3), `experiment-log.md` (E006), `decision-log.md`
  (D018), `claims.csv`.
- **Suggested Pass 002 topic: explain the derate gap.** Measured summer/winter ratios are
  0.40–0.67; our ACC-physics model gives ~0.66–0.78.
  - **Decompose the excess** into four candidate causes:
    1. ACC conductance or approach (design versus real; H4 recirculation, wind, fouling).
    2. Fans at their limit.
    3. Brine or injection limits in summer (GETEM §5.7).
    4. Reservoir or brine temperature seasonality.
  - **Then ask whether any part can be recovered** for well under the cost of ACC bays,
    $2M per MW/K (C52).
  - **Data:** NDOM/NGDS well-level monthly flow and temperature for Nevada binary plants
    (Hanson, Mines and Wood, GRC 2014), plus the EIA-923 file already saved.
