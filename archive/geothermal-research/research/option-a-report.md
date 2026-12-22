# Option A: adaptive hybrid thermal buffering — investigation report

**Date:** 2026-11-23. **Verdict:** rejected under the examined conditions (D014).
**Tags:** [F] sourced fact · [M] model result · [A] assumption · [S] speculation.

## 1. What was tested

**The proposal** (user-pasted):
- A supplemental cold store beside an existing air-cooled condenser (ACC).
- It carries part of the condenser duty only in high-value hours.
- Dispatch is optimised on real-time prices.
- It is charged by night air and uses no water.
- It must show a distinct advantage over evaporative cooling, which NREL rated cheapest.

**The test:** a 1-year hourly model on one common boundary (`research/models/option_a_hybrid.py`, E005).
- **Boundary:** net kWh_e, capex, water and parasitics.
- **Options compared:**
  1. Deluge or evaporative pre-cooling (incumbent, uses water).
  2. The same dry-cooler capacity bolted onto the ACC as extra bays (water-free incumbent, D012).
  3. Option A: a stratified pit store with night coolers and a supplementary condenser,
     discharged in price-ranked hours.
  4. Option A with shared coolers: the coolers also act as an indirect condenser when they
     are not charging.
- **Measured inputs:**
  - Fallon NV 2024 hourly weather (KNFL ASOS).
  - CAISO SP15 2024 day-ahead prices.
- **Assumed inputs:** the plant is assumed [A]. It is calibrated to NREL 48765's hot-hour
  slope, which the model reproduces as 244 kW_e/K against NREL's 198–254.

## 2. Results [M]

| Option (20 MW-class plant) | Net MWh_e/yr | LCOE central ($/MWh_e) | LCOE optimistic ($/MWh_e) | Water |
|---|---|---|---|---|
| Deluge | 1,070–3,490 | 45–71 | — | 52–87 L/kWh_e (NREL: 21–29) |
| Extra ACC bays | 3,140–9,190 | 73–100 | 44–60 | 0 |
| Option A store, 27 configurations | 590–4,540 | 229–1,956 | 95–720 | 0 |
| *Revenue benchmark:* NV PPA [F, C53] | — | 69–86 flat | | |

## 3. Why it fails: three mechanisms, each checked by hand

1. **Charging eats the gain.** Air-charging a store costs about K_fan/ΔT_night ≈ 0.01–0.025 kWh_e
   of fans and pumps per kWh_th. The store recovers only 0.025–0.036 kWh_e per kWh_th,
   following R ≈ (dW/dTc)/G_acc. The net is ~0.005–0.015 (C57).
   - At that net, the store can afford $0.4–4 per kWh_th of daily capacity.
   - The installed cost is $7.6–14 per kWh_th.
   - Most of that cost is coolers plus the supplementary condenser, not the pit.
2. **Same-cost coolers do better on the ACC (D012 resolved).** Bolted onto the ACC, the same
   coolers work every warm hour, at the ACC's larger temperature difference, with no second
   heat-exchanger crossing. At equal cooler cost they beat the store in every case (C59).
3. **Price selectivity concentrates value but cannot create it.**
   - Price-ranked dispatch raises the price captured from ~$40 to $55–113/MWh, and doubles
     the firm MW in the top-100 price hours.
   - That adds only ~$15–40k/yr, against a $0.15–1.7M/yr gap.
   - At Nevada plants on flat PPAs (C53) it adds nothing.
   - In CAISO the evening price peak sits after the thermal peak (C58).

**The "distinct advantage over evaporative" test.**
- Option A's only advantage is that it uses no water.
- Saving deluge's water this way costs ~$1–9 per m³.
- A cheaper water-free option already exists: extra ACC bays. So the water argument cannot
  rescue the store.

## 4. Prior art
Details are in `prior-art.csv` (P16–P22).
- **Closest prior art:** DOE FE0031886 (2024) [F]. Night-charged PCM pre-cooling of a coal
  plant's ACC. Techno-economic NPV −$176M to −$440M.
- **CSP plants:** an ideal latent store gained +0.1–0.6% annual net, and the material would
  need to cost ~10× less to break even [F, C55].
- **ARPA-E ARID:** prototypes only, with PCM degradation [F, P17, P18].
- **NREL:** never considered storage, but already valued hot-hour output with time-of-delivery
  factors [F, C48].
- **Novelty:** no price-dispatched cold store at a binary plant was found. That is not a claim
  of novelty, and in any case it is not useful.

## 5. What the result does not rule out
Any one of these would reopen the idea.
- **A free existing cold sink**, such as a lake or cold groundwater. This is storage in
  "place" rather than "time", and needs no charging coolers.
- **Firm-capacity payments** above ~$700–1,500/kW-yr.
- **Charging parasitics** below ~0.005 kWh_e/kWh_th.

**Model limits.**
- One site and one year.
- Assumed plant, with no off-design turbine or brine pinch.
- Perfect foresight, which flatters the store.
- A higher-R plant scales every option, so the ranking should hold, but this is untested.

## 6. Reframing
- **Extra water-free ACC capacity is near break-even** against flat PPAs: $44–100 versus
  $69–86 per MWh. The hot-weather derate therefore looks like a **deliberate design economy**,
  not an unsolved failure.
- **Any surviving idea must be cheaper per MWh_e than adding ACC bays.** The remaining
  candidates are:
  - **H4:** recover losses the ACC already suffers, such as recirculation, wind, fouling or
    fan limits.
  - **Cut deluge's water and corrosion cost.** Note this conflicts with the team's water-free
    priority.

## 7. Single most informative next action
Get **condenser pressure (or Tc) versus dry-bulb hourly data from one operating air-cooled
binary plant**, and compare it with design. A 2–3 K hot-day deficit would be worth ~3–5% of
hot-hour output for no storage at all. That sizes H4. The questions to ask are in `HANDOFF.md`.
