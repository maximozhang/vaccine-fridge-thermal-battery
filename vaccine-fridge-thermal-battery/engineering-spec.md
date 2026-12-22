# Engineering Specification: Thermal Battery Module (TBM) for Medical Refrigerators

Version 0.1 (concept), 2026-11-23. Status: concept specification. Every numeric
value is either a **target** (a requirement we set), a **model result** from
`models/tbm_model.py` (synthetic inputs), or an **assumption**. Nothing here has
been measured on hardware. Items tagged [VERIFY] still need a primary source.

---

## 1. Problem statement

**Bottleneck.** A refrigerator holding vaccines or medicines at +2 to +8 °C
leaves that range within roughly 1–3 h of losing power. (Model result, Step 7:
2.1 h for a mains chest fridge and 1.3 h for a domestic upright, both without
thermal mass added. Real units vary.) Rural clinics see daily load-shedding,
multi-day outages, or no grid at all.

**Goal.** Add 24–120 h of holdover to a refrigerator the clinic *already owns*,
without replacing it and without electrochemical storage sized for the full
outage.

**Non-goals.** This is not a new refrigerator design. Version 1 does not replace
WHO-prequalified ice-lined (ILR) or solar direct-drive (SDD) refrigerators where
those are already installed and working. It does not cover freezers (−20 °C) or
ultra-cold storage.

---

## 2. Closest prior art and the material difference

| Prior art | Mechanism | How the TBM differs |
|---|---|---|
| Ice-lined refrigerators (WHO PQS E003/RF03) | Ice bank built into the cabinet walls, mains compressor | ILR is a whole appliance. The TBM attaches to an existing one. |
| Solar direct-drive refrigerators (WHO PQS E003/RF05) with ice or PCM banks | PV drives the compressor directly; storage is thermal, with no battery for the compressor | Same principle, but sold as a complete fridge. The TBM is the cold-storage-and-charging half only. |
| Passive long-term vaccine storage (e.g. Arktek-type devices) [VERIFY] | Super-insulated vessel with ice, no power | Needs ice made elsewhere and swapped in manually. The TBM charges itself. |
| Building and data-centre ice storage (Nostromo IceBrick) | Modular ice cells on a chilled-water loop, peak shifting | Scale of kW to MW, comfort or IT cooling, economics driven by tariffs. The TBM works at tens of W_th, protects a safety-critical temperature band, and its value is resilience. |
| Agricultural cold rooms with thermal batteries (e.g. Ecozen, Promethean Power) [VERIFY] | PCM or ice bank charged by solar or grid | Different temperature band and product tolerance, no freeze protection, cold-room scale. |
| Cold packs and water bottles placed in domestic fridges | Sensible or latent mass inside the cabinet, uncontrolled | Takes up storage volume, charged at cabinet temperature, no controlled discharge. The TBM is external, has its own evaporator, and has gated discharge. |

**Novelty status:** not established. A quick search found no retrofit product with
this exact architecture, but under the project's evidence rules that is not
evidence of novelty. **Usefulness** is tracked separately (Sections 9–10).

---

## 3. Target hosts (segments)

| ID | Host | Why it matters | Modelled parameters (assumption) |
|---|---|---|---|
| H1 | Domestic upright fridge used for medicines | Widely reported in small clinics and pharmacies [VERIFY prevalence]. Not prequalified, so a retrofit raises no prequalification problem. | UA 1.0 W/K, compressor 70 W_th, cabinet thermal mass 50 kJ/K |
| H2 | Mains-powered purpose-built chest vaccine fridge | Core EPI equipment in grid-connected rural facilities | UA 0.5 W/K, compressor 60 W_th, 40 kJ/K |
| H3 (later) | Insulin and pharmacy fridges, lab reagent fridges | Same +2 to +8 °C band, often fewer procurement constraints | not modelled |

**Regulatory note.** Changing a WHO-prequalified refrigerator may void its
prequalification or warranty [VERIFY with WHO PQS and manufacturers]. Version 1
therefore targets **H1 and H3 first**. H2 is pursued only through a
manufacturer partnership or by prequalifying the module itself.

---

## 4. Functional requirements

| # | Requirement | Target | Basis |
|---|---|---|---|
| FR1 | Storage temperature during discharge | Cabinet +2.0 to +8.0 °C, 100% of the time | WHO storage band (SOURCED, standard) |
| FR2 | Freeze protection | No product below +2 °C. Air returned to the cabinet ≥ +1.0 °C at all times. | Freeze-sensitive vaccines. Mirrors PQS "Grade A" intent [VERIFY clause]. |
| FR3 | Holdover (autonomy), hot zone | Tier A ≥ 24 h, Tier B ≥ 72 h, Tier C ≥ 120 h, at 43 °C constant ambient, from full charge, cabinet loaded | 72 h matches the SDD hot-zone autonomy criterion in the PQS RF06 protocol (search result; confirm the current clause) |
| FR4 | Recharge | From empty to ≥ 90% within 12 h of available power (grid), or within one clear-sky day (solar) at 32 °C ambient | Model Step 4 |
| FR5 | Discharge needs no electricity | Ice variant: gravity loop with wax-actuator damper, 0 W_e. PCM variant: fan ≤ 3 W_e from an internal 50–100 Wh cell. | Design choice |
| FR6 | No interference when grid is on | The host thermostat controls the cabinet. The damper stays closed while the cabinet is below +6.5 °C. | Control logic (Section 7) |
| FR7 | Installation | No cutting of the host cabinet walls (refrigerant lines may run inside them). Fits through a door-gasket adapter or a replacement lid. ≤ 2 h by a trained technician. | Retrofit constraint |
| FR8 | Monitoring | Cabinet, store, and returned-air temperatures logged at ≤ 10 min intervals for ≥ 30 days; local alarm. Compatible with PQS-type 30-day temperature recorders [VERIFY category E006]. | Programme practice |
| FR9 | Ambient operating range | +10 to +43 °C, up to 90% RH | PQS hot-zone convention |
| FR10 | Life | 10 years for enclosure and storage medium. Compressor ≥ 5 years MTBF. Water packs replaceable locally. | Assumption |

---

## 5. System architecture

```
          PV (optional)        Grid (when present)
               \                    /
                +---[ Charge controller / MPPT, 12/24 V DC ]---+
                                                                |
   +------------------- THERMAL BATTERY MODULE -----------------+---------+
   |  Variable-speed DC compressor --> condenser (fan-cooled, outside)    |
   |          |                                                          |
   |  Evaporator plates <--> STORE: water packs (ice, 0 C)                |
   |                         or +5 C PCM cassettes                        |
   |  Insulation: 80 mm PU (or VIP), UA_shell <= 0.30 W/K                 |
   |  Upper port --[wax-actuator damper]--+       +-- lower port          |
   +--------------------------------------|-------|-----------------------+
            warm cabinet air rises (in) --+       +--> cold air sinks (out)
                                          |       |     via diffuser/baffle
   +--------------------------------------v-------v-----------------------+
   |                 HOST REFRIGERATOR CABINET (+2 to +8 C)                |
   |   host compressor + thermostat run normally whenever grid is on       |
   +-----------------------------------------------------------------------+
```

Two mechanical variants:

- **TBM-L (lid).** For chest fridges. A replacement insulated lid holds the store
  and the gravity ports. Cold air sinks straight into the chest, and cold air is
  retained when the lid opens. The compressor and condenser sit in a side pod
  linked by a flexible refrigerant line.
- **TBM-S (side or top).** For upright fridges. The module sits on top or
  alongside, with two insulated ducts through a door-gasket adapter plate. The
  ports must be ≥ 0.4 m apart vertically for the gravity loop.

Two storage-medium variants:

| | **Ice (baseline)** | **+5 °C PCM** |
|---|---|---|
| Medium | Water in standard 0.6 L water packs | Organic or eutectic PCM in sealed cassettes (supplier TBD) |
| Melt point | 0 °C | ~+5 °C (assumed) |
| Usable latent (assumed 85% utilisation) | 284 kJ/kg | 153 kJ/kg (from an assumed 180 kJ/kg) |
| Discharge drive ΔT (cabinet 6.5 °C) | 6.5 K, so a passive gravity loop works | ~1.5 K, so a fan is required |
| Freeze risk | **Main risk.** Air leaving the store can approach 0 °C. | Inherently low |
| Medium cost (assumption) | $32–82 per kWh_th incl. packs and enclosure | $115–280 per kWh_th |
| Local replaceability | High: water and standard packs | Low |
| Model verdict | Recommended baseline, subject to freeze test F2 | Fallback if F2 fails. Fan and HX must be sized up for H1. |

---

## 6. Sizing (model results, `models/tbm_model.py`, design ambient 43 °C constant)

### 6.1 Heat-load budget (Step 1)

| Host | Ambient | Cabinet load | kWh_th/day | Host COP | Host kWh_e/day |
|---|---|---|---|---|---|
| H1 domestic | 32 °C | 27.7 W | 0.67 | 1.31 | 0.51 |
| H1 domestic | 43 °C | 38.7 W | 0.93 | 1.11 | 0.84 |
| H2 chest | 32 °C | 13.8 W | 0.33 | 1.61 | 0.21 |
| H2 chest | 43 °C | 19.3 W | 0.46 | 1.34 | 0.35 |

Wall conduction dominates. Door openings add < 1 W on average under the assumed
8 openings/day. Warm restocking is not yet included.

### 6.2 Store size, including module shell loss (Step 2)

| Host | Tier | kWh_th | Ice: kg / 0.6 L packs | +5 °C PCM: kg / litres |
|---|---|---|---|---|
| H2 | A, 24 h | 0.77 | 9.8 kg / 17 packs | 17 kg / 23 L |
| H2 | B, 72 h | 2.32 | 29 kg / 49 packs | 52 kg / 68 L |
| H2 | C, 120 h | 3.86 | 49 kg / 82 packs | 87 kg / 113 L |
| H1 | A, 24 h | 1.24 | 16 kg / 27 packs | 28 kg / 37 L |
| H1 | B, 72 h | 3.72 | 47 kg / 79 packs | 85 kg / 110 L |

The module's own shell loss (0.30 W/K × (43 − 0) ≈ 13 W) is **comparable to the
H2 cabinet load (19 W)**. Insulating the module is therefore the single biggest
design lever after store mass (sensitivity: shell UA ×2 → −29% holdover). Use
vacuum insulation panels if cost allows.

### 6.3 Discharge path (Step 3)

- **Gravity loop, ice:** ports of 0.029 m² each (≈170 mm square) for H2 and
  0.058 m² (≈240 mm square) for H1 carry 1.5× the 43 °C mean load at a 6.5 K
  driving ΔT. The loop is self-regulating: if the cabinet warms, ΔT rises and so
  does flow. Holdover is therefore limited by the store, not by heat transfer
  (halving the port area changed simulated holdover by 0%).
- **+5 °C PCM:** gravity ports would need to be 0.26–0.53 m² (impractical), so a
  fan is required. A 10 L/s fan loop at ε = 0.6–0.7 carries 12.6 W_th at 6.5 °C
  and 25 W_th at 8 °C. **That is enough for H2 but not for H1** (model: H1 + PCM
  spent 1,600–7,700 min above 8 °C over 7 days). For H1, use ≥ 2× the airflow
  and HX area.
- **Charging through the cabinet is rejected.** A PCM melting inside the 2–8 °C
  band can be charged *and* discharged through cabinet air only with ≤ 3 K
  driving force each way, right at the band edges (Step 3c). The module needs its
  own evaporator.

### 6.4 Charging (Step 4, H2)

| Medium | Ambient | Module COP | Compressor electrical input at 100 W_th | Recharge 24 h tier | Recharge 72 h tier |
|---|---|---|---|---|---|
| Ice (evap −10 °C) | 32 °C | 1.71 | 59 W_e | 5.6 h | 16.8 h |
| Ice | 43 °C | 1.42 | 71 W_e | 7.7 h | 23.2 h |
| +5 °C PCM (evap −3 °C) | 32 °C | 2.01 | 50 W_e | 5.3 h | 15.8 h |

- Compressor: variable-speed 12/24 V DC hermetic, 40–80 W_e class (assumption: a
  common solar-fridge compressor type; select a specific model later).
- Solar-only daily recharge (H2, 24 h tier, 32 °C): 73–125 W_p of PV for 6.0–3.5
  peak-sun-hours. Specify **250 W_p** to recover from a cloudy day and to run
  Tier B.
- FR4 (≤ 12 h grid recharge) is met for Tier A. Tier B needs **≥ 150 W_th**
  charging capacity, or recharge spread over several grid windows (SOC recovery after S2
  has not yet been checked in the model).

---

## 7. Control logic

All set-points are targets to be tuned on the bench.

```
Every 10 s:
  read T_cab, T_store, T_return, power_available (grid | PV)

  # Discharge: autonomous, needs no electronics in the ice variant
  damper opens  when T_cab > +6.5 C        (wax actuator, mechanical)
  damper closes when T_cab < +4.5 C
  FREEZE INTERLOCK: if T_return < +1.0 C -> force damper closed (solenoid
                    latch or second wax element); alarm

  # Charge
  if power_available and (SOC < 90% or T_store > T_melt + 0.5):
        run module compressor (speed limited by available PV power)
  stop when T_store <= T_stop   (ice: -1 C; PCM: +3 C)   # limits subcooling
  never run if T_store < T_stop - 1  (sensor-fault guard)

  # Host
  host thermostat untouched (on > +6 C, off < +3 C, typical)
  damper threshold (+6.5 C) sits above host cut-in, so the store is not
  discharged while the host is running

  # Alarms: T_cab > +8 or < +2 for > 10 min; SOC < 25%; compressor fault
```

Why the charge stops at −1 °C: ice subcooled to −8 °C would send air below 0 °C
into the cabinet. With the stop at −1 °C, the coldest returned air in simulation
was **+0.7 to +1.7 °C**. That meets the ≥ 0 °C indicator but is **marginal
against FR2's +1.0 °C** in the solar-only chest case. The freeze test (F2) is
therefore the gating experiment.

---

## 8. Simulated performance (Step 5; SYNTHETIC, 7 days, 26–43 °C daily ambient)

Store sized for Tier B (72 h at constant 43 °C).

| Scenario | H2 no module: % time in 2–8 °C | H2 + ice | H2 + PCM | H1 no module | H1 + ice | H1 + PCM |
|---|---|---|---|---|---|---|
| S1 daily 12 h load-shedding | 56% | **100%** | 100% | 45% | **100%** | 82% |
| S2 72 h outage | 55% | **100%** | 100% | 53% | **100%** | 68% |
| S3 random weak grid (~40% off) | 73% | **100%** | 100% | 57% | **100%** | 84% |
| S4 no grid, 250 W_p PV only | 2% | **100%** | 100% | 1% | **100%** | 23% |

Other results:

- Minimum state of charge in S2: 17% (ice, H2), so about 20% margin is left at
  72 h. Step 7 holdover from full charge: **96 h ice / 85 h PCM** (H2).
- **Electricity penalty:** in S1 (H2), total electricity rose from 1.58 kWh to
  2.84 kWh over 7 days (+80%), from module shell loss and the colder evaporator.
  The module buys resilience, not efficiency.
- Energy-balance closure: the integrated heat flows match the stored-energy
  change in every run (residual ~1e-8 J). This checks the bookkeeping, not the
  physics.

---

## 9. Bill of materials and cost (assumptions, 2026 USD, small batch)

> **Superseded 2026-11-24 by `cost-reevaluation.md`.** It rebuilds the BOM with sourced prices, adds UNICEF benchmarks, and finds that only designs without a dedicated compressor can approach $200.

| Item | Low | High |
|---|---|---|
| DC compressor, controller, charge electronics | $250 | $450 |
| Evaporator plates, condenser, refrigerant work | $60 | $120 |
| Insulated enclosure (PU; VIP increases cost) | $100 | $220 |
| Damper (wax actuator), ducts or lid, gasket adapter, diffuser | $50 | $120 |
| Sensors, logger, alarm | $50 | $120 |
| Installation | $80 | $250 |
| **Fixed subtotal** | **$590** | **$1,280** |
| Storage, ice (water packs + extra enclosure) | $32/kWh_th | $82/kWh_th |
| Storage, +5 °C PCM | $115/kWh_th | $280/kWh_th |
| Optional 250 W_p PV kit | $150 | $300 |

### Comparison at equal holdover (H2, 43 °C; Step 6)

| Holdover | TBM-ice capex | Li-ion + inverter capex | Marginal $/extra day: ice vs Li-ion |
|---|---|---|---|
| 24 h | $615–1,343 | $438–1,067 | $25–63 vs $238–617 |
| 72 h | $664–1,470 | $915–2,300 | same |
| 120 h | $714–1,597 | $1,392–3,533 | same |

- **Break-even:** at mid-range assumptions, the TBM's capex drops below a
  battery-plus-inverter system at about 40 h (between the 24 h and 48 h table rows) of holdover. Below
  that, batteries are cheaper up front.
- The Li-ion figures include inverter standby (6–12 W), which is a large share of
  battery energy over long outages. They do **not** include battery replacement
  in hot climates. Including it would move the break-even earlier.
- A generator costs $62–450/yr in fuel at 500 outage hours/yr, and $550–3,940/yr
  at 4,380 h/yr (daily 12 h shedding), plus the genset and fuel logistics.
- Buying a new SDD fridge costs $3,000–6,000 installed (assumption [VERIFY]
  against the UNICEF Supply Catalogue), so a TBM at $0.7–1.6k must reach
  comparable reliability to be worth choosing.

---

## 10. Risks, failure modes, falsification

| ID | Condition that falsifies or reshapes the concept | Current model status | Cheapest test |
|---|---|---|---|
| F1 | Real clinic fridges have cabinet UA > ~2 W/K | Assumed 0.5–1.0 W/K (unmeasured) | Power-off warm-up test on 2–3 real units: UA = C·(dT/dt)/(T_amb − T_cab) |
| F2 | Returned air < +1 °C or product near the inlet < +2 °C | Model minimum +0.7 to +1.7 °C (lumped; stratification not modelled) | Bench test with thermocouples on dummy vials near the inlet |
| F3 | Installed TBM cost ≥ Li-ion + inverter at the site's required holdover | Mid-range break-even 24–48 h | Collect real outage-duration data from target clinics; obtain supplier quotes |
| F4 | Charging windows too short; SOC ratchets down | S1/S3 SOC min ~82%, stable over 7 days | Use measured outage logs in place of the synthetic schedules |
| F5 | Retrofit voids prequalification or warranty; EPI buyers refuse | Unknown | Ask WHO PQS and 1–2 manufacturers |
| F6 | Condensation or ice on the ports blocks airflow or damages the damper in humid sites | Not modelled | Run a humid-chamber cycle test |
| F7 | Wax-actuator hysteresis or drift over 10 years | Not modelled | Bench cycling of the actuator |

**Kill criteria.** Stop the concept if F1 *and* F3 both fail, or if F2 fails for
both media.

---

## 11. Verification plan

1. **Desk:** confirm the PQS clauses (RF03, RF05, freeze protection, autonomy
   test method), real host UA values, and a supplier list.
2. **Bench, phase 1 (≈$300–600):** a borrowed domestic fridge, a 10 kg ice
   module in a cooler box with a manual damper, and 6 thermocouples. Measure host
   UA, holdover, returned-air temperature, and stratification.
3. **Bench, phase 2:** add a DC compressor, a wax damper, and the controller.
   Run 24 h cycles at 32 and 43 °C (environmental chamber or heated room).
4. **Field pilot:** 3–5 units at clinics with logged outages and 30-day
   recorders, alongside an unmodified control fridge.
