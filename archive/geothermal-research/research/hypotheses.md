# Hypotheses

Statuses: **active**, **downgraded**, **deprioritized** (market reason, not
physics), **rejected** (a bound eliminates it). Novelty and usefulness are
tracked separately. "Novelty: unassessed" means no adequate prior-art search
has been done yet. A quick search finding nothing is not novelty.

All bounds come from `research/models/bounds.py` (inputs are assumptions)
unless stated otherwise.

---

## Gate G0, common to all storage hypotheses: the recovery ratio

Every hypothesis below depends on **R = kWh_e of net output recovered per kWh_th
of stored cold delivered**. If R is small, the store's cost per kWh_th must be
proportionally tiny. Compute R from a binary-cycle model before investing in
any single hypothesis. Then compare against the incumbents (deluge, oversized
ACC) on the same boundary.

---

## H0: Night-air paraffin PCM cooling battery (the original concept)
**Status:** downgraded (pending test). **Novelty:** low. **Usefulness:** unproven.

1. **Bottleneck:** hot-afternoon condenser duty.
2. **Mechanism:** paraffin (RT28HC, ~28 °C melt) frozen by night air and melted
   by the afternoon loop.
3. **Prior art:** ARPA-E ARID PCM projects (P01–P03), CALMAC (P10), solar
   thermal night cool storage (P04).
4. **Difference:** the melt point is matched to the warm loop.
5. **Why it could help:** a nearly constant discharge temperature.
6. **Bound:** paraffin stores ~180 kJ/kg but conducts only 0.2 W/m·K. For air-cooled
   geothermal the usable gap between store and condensing temperature is
   likely >10 K [A]. Sensible chilled water then gets ~11.6 kWh_th/m³ at 10 K,
   with no conductivity bottleneck and much lower cost [M/A].
7. **Falsifier:** if a chilled-water tank of equal cost delivers ≥ the same
   kWh_e recovered across the site's hourly weather, H0 is rejected.
8. **Cheapest test:** a store model with both media fed by the same cycle model
   and hourly weather.

## H1: Seasonal cold (winter ice pile or pond, or a winter-chilled aquifer)
**Status:** active. **Novelty:** unassessed (ice ponds and ATES are close prior
art). **Usefulness:** unknown.

1. **Bottleneck:** daily storage sees only the diurnal swing, and it under-recharges
   in heat waves because hot days come with hot nights. The derate is largely
   seasonal (C04, needs a source).
2. **Mechanism:**
   - Freeze water in winter (spray or snowmaking-style, or pond freezing) into
     an insulated pile, or inject winter-chilled water into a shallow aquifer.
   - Draw it down only on summer peak hours to carry part of the condenser duty.
3. **Prior art:** seasonal ice ponds (P15, needs a source), ATES (P14, needs a
   source), snow-cooling storage (needs a source).
4. **Difference:** prior uses serve building comfort cooling. Here each kelvin
   of condensing temperature buys kWh_e on the highest-value hours, and the
   charge window (winter freezing hours) is uncorrelated with heat waves.
5. **Why it could help:** it decouples the summer from hot-night recharge
   failure, and it gives large, cheap charging energy because winter cold is
   free.
6. **Bound [M]:**
   - 23–85 GWh_th per summer (central 43).
   - As ice: ~460 kt, or ~0.5 M m³ (a 10 m pile over ~5 ha) before melt losses.
   - As aquifer: ~4–8 M m³ at 100% recovery.
7. **Falsifier, any of:**
   - Spring and summer melt or thermal losses above ~50%.
   - Ice-making parasitic kWh_e (pumps, sprays) above the R-weighted kWh_e recovered.
   - Too few winter freezing hours at the site (wet-bulb ≤ −2 °C).
   - No suitable aquifer.
8. **Cheapest test:** hourly measured winter weather for a target site →
   freezing-degree-hours, then ice made per m² of spray area. Add a
   literature search for measured seasonal ice-pond and snow-storage retention.

**Disproof attempt to run:** the pile is huge relative to its value per kWh_th
(G0), and melt losses scale with surface area. Check whether the
surface-to-volume ratio at ~0.5 M m³ allows acceptable losses.

## H2: Direct-contact condensing of the working fluid into the cold store
**Status:** active, high risk. **Novelty:** unassessed (East Mesa used direct
contact on the evaporator side; direct-contact condensers are common in flash
steam plants with water only). **Usefulness:** unknown.

1. **Bottleneck:** wall approach losses. A store adds a heat-exchanger crossing,
   and each crossing costs ~3–5 K for tube types (C23).
2. **Mechanism:** spray or bubble working-fluid vapor (immiscible, e.g.
   isobutane) into chilled store water. It condenses on contact and separates
   by density; the liquid organic floats.
3. **Prior art:** the East Mesa direct-contact pilot (P08), flash-plant
   direct-contact condensers, and the direct-contact heat-exchanger literature.
4. **Difference:** condenser side, immiscible organic, condensing against a
   stored cold reservoir.
5. **Why it could help:** it removes one wall crossing, which may recover
   1–4 K of usable gap [A] at very low heat-exchanger cost.
6. **Bound:** to compute. Value = (K saved) × dP_net/dT_cond × hours.
7. **Falsifier, any of:**
   - (a) Plate heat exchangers already reach ~1–2 K approach at acceptable
     cost (C24), leaving ≤1–2 K advantage.
   - (b) Dissolved air from the open store enters the cycle as
     non-condensable gas and raises condenser pressure by more than the
     approach saved (C33).
   - (c) Working-fluid losses through solubility and entrainment are
     unacceptable.
   - (d) Hydrocarbon safety rules it out.
8. **Cheapest test:**
   - A desk calculation of air ingress: Henry's law × store flow, compared with
     the plant's non-condensable gas removal capacity.
   - A search for direct-contact condensation coefficients for immiscible organics.

## H3: Radiative sky cooling to take the store below ambient
**Status:** downgraded (top-off role only). **Novelty:** probably low (C26,
needs a source). **Usefulness:** limited by area.

1. **Bottleneck:** dry charging can't go below dry-bulb temperature; hot nights.
2. **Mechanism:** sky-facing panels emit in the 8–13 µm window and chill the
   store a few kelvin below night air.
3. **Prior art:** radiative cooling materials (Stanford, Fan and Raman group)
   and SkyCool panels (P13). Both need sources.
4. **Difference:** charging a power-plant cold store, as a top-off only.
5. **Why it could help:** it adds sub-ambient kelvin on exactly the warm nights
   when air-only charging fails.
6. **Bound [M]:** at 40–100 W/m² [A], supplying the whole daily store takes
   26–64 ha, and 20% of it takes 5–13 ha.
7. **Falsifier:** measured site hot-night net cooling below ~40 W/m², or extra
   ACC bays delivering the same kWh_e for less.
8. **Cheapest test:** find measured desert nighttime radiative cooling flux
   data, then price the area against ACC bays.

## H4: Recover the existing ACC's real-world losses (retrofit, water-free)
**Status:** new, to bound. **Novelty:** unassessed (wind screens and ACC
wind/recirculation studies exist, e.g. Kröger's work at Stellenbosch, which
needs a source). **Usefulness:** unknown.

1. **Bottleneck:** installed ACCs may run several kelvin worse than their
   design on hot or windy days [A, needs source]. Suspected causes are
   recirculation of hot plume air into the fan inlets, wind starving the fans,
   fouled fins, and fans already at maximum speed.
2. **Mechanism:** add-on air-side fixes such as plume and recirculation
   barriers, inlet guides, fin cleaning or coatings, and fan upgrades. A small
   parallel condenser module could also be added.
3. **Prior art:** wind screens on power-plant ACCs and the ACC wind-effect
   literature. Both need sources.
4. **Difference:** to define after the prior-art read. A candidate is
   targeting binary-plant ACCs specifically, since organic working fluids
   condense at lower pressure and give different bundle designs.
5. **Why it could help:** it works every hot hour, needs no storage, and avoids
   the R ≈ 0.036 penalty. ~1.5% output per K (E002), so even 2–3 K recovered is
   worth 3–5% of hot-hour output [M].
6. **Bound:** to compute. Value = K recovered × 1.5%/K × MW × hot hours.
7. **Falsifier:** real binary-plant ACCs show under ~1 K deviation from design
   on hot days, or existing wind screens already capture the gain.
8. **Cheapest test:** a literature search on measured ACC performance deficits
   (wind, recirculation, fouling). Then ask a plant operator for condenser
   pressure versus dry-bulb data.

## H5: Earthworks-cheap cold store (lined pit or pond) charged by night dry coolers
**Status:** **rejected for the modeled case (E005, D014)**. The pit volume itself is cheap
enough (C51), but the night coolers and the supplementary condenser are not. Added ACC bays
of the same cooler conductance dominate it (C59). **Novelty:** low for the medium, since
Danish pit stores are used for district heating. Unassessed for power-plant heat rejection.
**Usefulness:** negative under examined conditions.

1. **Bottleneck:** engineered tanks and PCM cost far more than the $4–17/kWh_th
   break-even (E002).
2. **Mechanism:**
   - Night: a lined, covered pit of water is cooled by dry coolers.
   - Afternoon: a parallel condenser module takes part of the plant's duty from the pit.
3. **Prior art:** Danish pit thermal energy storage (hot-water side), plus
   night cool storage studies for dry-cooled solar thermal plants (P04).
4. **Difference:** used as a cold store for a power-plant heat sink, which runs at a
   low temperature so cheap liners suffice [A], and retrofitted beside an existing ACC.
5. **Why it could help:** the volume cost may be €2–3/kWh_th (C40, needs a source),
   which is inside the break-even window.
6. **Bound:** 255 MWh_th is about 22,000 m³ at 10 K. The charging coolers would be
   about 18% of the ACC's capacity (C41).
7. **Falsifier:**
   - Cost of volume, charging coolers, parallel condenser and land exceeds
     $17/kWh_th.
   - Or the same coolers bolted onto the ACC give more net kWh_e per dollar (D012).
   - Or hot nights leave the pit under-charged on the days that matter.
8. **Cheapest test:** find primary pit-store cost data. Then run an hourly model
   comparing pit+coolers against coolers-on-ACC with a year of weather.

## H6: "Option A", an adaptive hybrid thermal buffer (user-proposed 2026-11-23)
**Status:** **rejected for the modeled case (E005, D014)**. **Novelty:** low to moderate.
No published price-dispatched cold store at a binary plant was found (P16–P21), but the
parts are all prior art. **Usefulness:** negative under examined conditions.

1. **Bottleneck:** hot-hour derate of air-cooled binary plants (C46, C47).
2. **Mechanism:** a supplemental night-air-charged cold store. It carries a chosen fraction
   of condenser duty only in the highest-value hours. Dispatch is optimised on real-time
   prices, and it uses no water.
3. **Closest prior art:**
   - DOE FE0031886 night-charged PCM inlet pre-cooling, coal ACC, NPV strongly negative (P16).
   - ARPA-E ARID ACT and UC projects (P17, P18).
   - CSP night cool storage (P19, P20).
   - PNL storage ponds (P21).
   - NREL evaporative supplements, already valued with TOD factors (P22, C48).
4. **Difference:** a binary-plant host, partial duty, and price-optimised dispatch.
5. **Why it could help:** value concentrates in a few hours, so a small store might capture
   a high price.
6. **Bound (E005):**
   - The net store recovery is only ~0.005–0.015 kWh_e/kWh_th. Night-charging fans eat most
     of the 0.025–0.036 recovered (C57).
   - Break-even installed cost is $0.4–4/kWh_th of daily capacity. The installed cost is
     $7.6–14/kWh_th.
   - Hourly model, KNFL 2024 weather, SP15 2024 prices: store LCOE $230–1,960/MWh_e (central)
     or $95–720 (optimistic). Deluge costs $45–71 and added ACC bays $44–100 (C56).
   - Price-optimised dispatch adds about $15–40k/yr over temperature-ranked dispatch. The cost
     gap is $0.15–1.7M/yr.
7. **Falsifier (met):**
   - The store loses to the same coolers added to the ACC (D012) at every size and cost case.
   - Avoiding deluge's water with the store costs about $1–9 per m³ saved, from the optimistic
     to the central case, using either the model's or NREL's water intensity.
   - Water rights in Churchill County sell for ~$12,500/AF, which is ~$1/m³·yr annualised.
   - Even when water is valued that high, the water-free bays still beat the store. Water value
     therefore cannot rescue it.
8. **What would reopen it:** any one of these would change the verdict.
   - A site with a free existing cold sink, such as a lake or cold groundwater. That is
     "place" storage, which needs no charging coolers.
   - Capacity payments above ~$700–1,500/kW-yr for firm hot-hour MW.
   - A charging method with much less than 0.005 kWh_e of parasitic per kWh_th.

## Rejected
- **R1, real-time chiller or heat-pump boost:** required COP 28 exceeds Carnot 15 (C38).
- **R2, borehole field as the bulk sink:** needs more than 500 km of borehole (C39).
- **R3, H5 pit store and H6 Option A buffer:** dominated by added ACC bays and by deluge (E005, D014).

---

## Deprioritized (recorded so they aren't rediscovered)

- **D-A: generic electric-charged ice storage for buildings or plants.** Mature
  and crowded (CALMAC, Nostromo, others). No technical edge identified. This
  is a market reason, not a physics limit.
- **D-B: the data-center warm-water loop niche.** Supply temperatures are trending
  to 40–45 °C (C29), which shrinks the hours that need help.

---

## Pass 001 hypotheses (details in `pass-001.md`)

- **HB1: shift brine heat input in time (wellfield as buffer).** Status: **rejected** (E006, D018).
  - Gain is +0.34 to 0.72% against the pre-set 1% bar.
  - Its premise (a winter turbine cap) is contradicted by the evidence (C61, C64).
  - Prior art optimises in the opposite direction (C65).
  - Novelty: low. Operational brine optimisation exists.
- **HB2: solar-thermal summer boosting.** Status: **rejected as dominated, not novel.**
  - About $150/MWh_e against PV at about $55 to 65 (C68).
  - Already built at Stillwater (P23).
- **HB3 = H4: recover the existing ACC's real-world deficit.** Status: **promoted to the top
  candidate.**
  - Measured summer loss is 1.5 to 2.5 times the modeled loss (C60, C62). If the excess is
    addressable, it is the largest prize found so far.
  - Novelty: unassessed.
