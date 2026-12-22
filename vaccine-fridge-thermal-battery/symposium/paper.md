# A Plug-in Thermal Battery That Makes Ordinary Fridges Vaccine-Safe

*Symposium paper, version 0.2, 2026-11-24. This version describes the add-on design and replaces the v0.1 lid design.*

**Evidence status.** This is a concept design with simulation results:
- All fridge and component parameters are assumptions.
- All weather and outage profiles are synthetic.
- Costs are estimates, except the rows sourced from UNICEF price data.
- No hardware has been built or measured.
- Items marked [VERIFY] need a primary source.

---

## Abstract

Close to one billion people in low- and lower-middle-income countries are served by health facilities with
unreliable or no electricity [1]. Small clinics and pharmacies often store vaccines in ordinary domestic
fridges [VERIFY]. In our model, these fridges leave the +2 to +8 °C range about 3 h after power loss.

We propose a plug-in add-on with two parts:
- **a smart controller**, which switches the fridge's own compressor using a probe that reads like a vaccine vial;
- **1–3 fan-switched cold cassettes**, each an insulated 6 kg water store. The fridge's own compressor freezes them through a sealed air loop to its cold plate, and the controller releases their cold during outages.

In a one-minute simulation with daily ambient of 26–43 °C:
- **Daily 12 h load-shedding:** 100% of time in range, against 45–56% for the same fridges alone. This holds for a domestic fridge with two cassettes and a chest fridge with one.
- **72 h outage:** three cassettes keep a chest fridge in range throughout.
- **Freezing:** no run spent any time below +2 °C.

A design iteration showed why the fans matter. Bolting the ice to the cold plate let it subcool to −9 to
−10.5 °C and leaked cold uncontrollably, giving 84 min below +2 °C in one case.

The estimated installed price is about $120 with one cassette and $180 with two. For comparison:
- battery-and-inverter backup: $481–1,282;
- a new prequalified mains fridge: $768–2,657 (UNICEF 2025–26).

The controller is designed so that fleets of kits can later be scheduled as a distributed thermal battery
on renewable mini-grids.

**Keywords:** cold chain, thermal energy storage, retrofit, vaccine refrigeration, demand flexibility, mini-grid

---

## 1. Introduction

**The problem.** Vaccines must stay between +2 and +8 °C, and many are damaged by freezing [VERIFY]. Clinics
bridge power cuts in one of four ways:
- batteries with an inverter, which are expensive per hour of backup and age quickly in heat;
- generators, which need fuel and an attendant;
- new prequalified ice-lined or solar fridges, which cost $768–4,829 at UNICEF prices before installation;
- moving vaccines into cold boxes, which takes labour and holds only 15–25 L.

**Origin.** The project began with phase-change storage for geothermal power plants. There, stored cold
recovered only 0.036 kWh_e per kWh_th, roughly 28–57:1 (internal model). In a fridge, the stored cold is
the end product: 1 kWh_th saves about 0.75 kWh_e of compressor work, or replaces 0.71–0.91 kWh_e of battery
capacity. That is 20–50× more value per unit of cold (Fig. 1).

**The idea.** Don't replace the fridge, and don't add a second compressor. Give the existing fridge a brain
and a small, switchable thermal battery that its own compressor charges.

## 2. Design (Figs. 3D-hero, 3D-cassette, 3D-controller, 10)

**Smart controller**
- **Connection:** plugs in between the wall and the fridge, with a 16 A relay switching the compressor.
- **Probes:** P1 vial probe in glycol (control), P2 cabinet air, P3 ice core, P4 cassette outlet.
- **Electronics:** ESP32-class microcontroller, mains-voltage sensing, two 18650 cells per cassette.
- **Interface:** display, alarm, 60-day log, phone app.

**Cold cassette**
- **Body:** 20 × 17 × 30 cm, insulated, with 6 kg of water on fins (0.47 kWh_th).
- **Charge fan:** sealed by a collar to the fridge's cold plate. When on, air loops between the cold plate and the ice.
- **Discharge fan:** with a bypass slot and diffuser, it sends metered cold to the cabinet.
- **Both fans off:** the ice is insulated from everything (about 0.25 W/K).

**Control (Fig. 11).** Five states:

| State | Behaviour |
|---|---|
| Cool | Holds the vial at 5 °C |
| Charge | Uses spare capacity; stops at −2 °C ice; cooling always first |
| Pre-charge | Tops up before predicted cuts |
| Outage | Full-speed fan pulses on battery |
| Recover | 3 min delay and voltage check |

Safety rules sit above every state:
- outlet below +2 °C: fan blocked;
- air below +2.5 °C: compressor off;
- every failure fails warm, with an alarm;
- a normally-closed relay falls back to the fridge's own thermostat.

## 3. Methods

`models/addon_sim.py` uses a 60 s step and three states: cabinet air, vial probe (30 min lag), and cassette
enthalpy, including subcooling.

**Compressor.** Capacity is 60 W_th (H2) or 70 W_th (H1), derated with ambient. While running, it splits
between the cabinet and the charge loop: Q = UA_charge·(T_ice − T_plate), with UA_charge = 4 W/K per
cassette, T_plate = −12 °C, and a cap of 70% of capacity.

**Discharge.** Effectiveness-NTU model, UA_hx = 6 W/K, airflow 12 W/K per cassette, 35% bypass.

**Hosts (assumed)**

| Host | UA | Thermal mass |
|---|---|---|
| H1 domestic upright | 1.0 W/K | 50 kJ/K |
| H2 chest vaccine fridge | 0.5 W/K | 40 kJ/K |

**Scenarios.** Daily 12 h load-shedding, one 72 h outage, and a random weak grid. Climates are a hot daily
swing (26–43 °C) and a cool room (13–23 °C).

**Comparator.** A "plate-contact" cassette, always conductively linked to the cold plate.

## 4. Results

### 4.1 Protection (Figs. 2, 3)

| Configuration | Daily shedding | 72 h outage | Weak grid |
|---|---|---|---|
| H1 alone | 45% | 52% | 57% |
| H1 + 2 cassettes | **100%** | 74% | **100%** |
| H2 alone | 56% | 55% | 73% |
| H2 + 1 cassette | **100%** | 76% | **100%** |
| H2 + 3 cassettes | **100%** | **100%** | **100%** |

Without the add-on, the chest fridge leaves range 3.1 h after power loss and peaks at 36 °C.

### 4.2 Sizing (Fig. 6)

Hours of cold from a full kit:

| Host | 1 cassette | 2 cassettes | 3 cassettes |
|---|---|---|---|
| H1 domestic | 7 h | 37 h | 56 h |
| H2 chest | 36 h | > 72 h | > 72 h |

One cassette on a leaky domestic fridge is power-limited, not energy-limited. A single 0.6 W fan can't
deliver 39 W at 43 °C, so the minimum for domestic fridges in hot climates is two cassettes.

### 4.3 Freeze safety (Figs. 4, 5)

Across all add-on runs:
- air never fell below +2.4 °C;
- the vial never fell below +2.5 °C;
- the outlet never fell below +2.1 °C;
- there were 0 min below +2 °C.

The plate-contact comparator let the ice subcool to −9 to −10.5 °C, gave 84 min below +2 °C (H2, 3
cassettes, 72 h outage), and spent only 77% of time in range on H1 with daily shedding.

Slower discharge airflow produces colder outlet air (+3.2 °C at full speed vs +0.5 °C at 25%, with 0 °C ice).
The fan therefore pulses at full speed rather than modulating.

### 4.4 Energy

For H1 with daily shedding:
- the add-on raises compressor energy from 3.63 to 4.44 kWh_e per week (+22%), mostly the cold stored for the night;
- fans add 0.1 kWh_e per week.

### 4.5 Cost (Fig. 7)

The parts list (estimates) gives the following installed prices:

| Kit | Installed price |
|---|---|
| Controller only | $40–100 |
| + 1 cassette | $61–183 (≈ $120) |
| + 2 cassettes | $88–269 (≈ $180) |
| + 3 cassettes | $116–356 |

Benchmarks (UNICEF FCA prices exclude installation):

| Option | Price |
|---|---|
| Long-range cold box | $96–128 |
| Freeze-preventive cold box | $205–239 |
| LFP battery + inverter (24 h) | $481–1,282 (model) |
| Prequalified mains fridge | $768–2,657 |
| Solar direct-drive fridge | $2,725–4,829 |

## 5. Discussion

**Where it is better (Fig. 12)**
- It fixes daily temperature control as well as outages.
- It needs less than 1 W during an outage.
- It needs no staff action.
- It costs a fraction of a battery or a new fridge.
- Logs and alarms are built in.

**Where it is worse**
- It is unproven, against commercial or prequalified alternatives.
- It only fits direct-cool compressor fridges; frost-free fridges get the controller only in v1.
- It takes up cabinet space: about 11 L per cassette.
- A 72 h outage on a leaky domestic fridge needs 3 or more cassettes.

**Limitations**
- The cabinet is a single thermal node, so cold spots near the outlet are not resolved.
- The cold-plate temperature and compressor capacity are assumed; real values vary by fridge and are what the commissioning test measures.
- Electrical safety, firmware and certification costs are not included.

**Novelty.** Controllers, monitors and built-in ice storage all exist. Our combination is a fan-switched
retrofit cassette with a freeze lockout, vial-probe control and a commissioning test. It is not established
as novel; check prior art and patents, including Sure Chill.

## 6. Proof plan (Figs. 13, 14)

| Stage | What we do | Pass rule |
|---|---|---|
| 0 Model | Done | — |
| 1 Bench prototype (≈ $60, 2–3 weeks) | Build on an old domestic fridge | Ice refreezes ≤ 14 h; outlet never < +2 °C; a 24 h cut held at 2–8 °C |
| 2 Climate tests | 25/32/43 °C; 24 h and 72 h cuts; 3 fridge models; at least 3 runs each | 100% in range; no vial < +2 °C |
| 3 Field pilot (5–10 clinics, 6 months) | Add-on fridge paired with a control fridge | Excursion-minutes at least 90% lower; zero freeze alarms |

**Kill criteria**
- a real fridge can't refreeze one cassette within a day of normal grid hours; or
- any vial goes below +2 °C with all freeze layers working.

## 7. Impact (Fig. 15)

**Primary endpoint:** excursion-minutes per fridge-month, compared with the paired control.

**Downstream chain**
- doses protected = doses stocked × cuts per year × P(discard | excursion);
- immunisation sessions not cancelled;
- fuel and CO₂ avoided;
- cost per dose protected.

No dose estimate is claimed until P(discard | excursion) is measured.

## 8. Future work: renewable thermal microgrid (Fig. 16)

Each cassette is a small, schedulable thermal battery, so the controller is designed to report and accept
signals:
- **Reports:** ice level, hours of cold, flexible load.
- **Accepts:** "charge now" or "defer".
- **Rule:** local safety always wins.

**Roadmap:** stand-alone kit → connected fleet → solar-aligned charging on mini-grids (refreeze at midday
surplus) → community thermal microgrid (solar and a shared ice hub charging swappable cassettes, with the
fleet dispatched as one battery).

**Illustrative scale:** 1,000 kits with 2 cassettes each could move about 0.8 MWh_e per day of cooling
energy to solar hours, and offer 50–90 kW of switchable load.

## 9. Conclusion

A ~$120–180 plug-in kit, made of a smart controller and fan-switched cold cassettes, can in simulation keep
ordinary fridges at +2 to +8 °C through daily load-shedding without any freezing. With three cassettes it
holds a chest fridge through 72 h. The next step is a $60 bench prototype to measure two things:
- how fast a real fridge refreezes a cassette;
- whether the outlet stays above +2 °C.

## References

1. WHO, World Bank, IRENA, SEforALL. *Energizing health*, Jan 2023. https://www.who.int/publications/i/item/9789240066960
2. UNICEF Supply Division price data: mains-powered refrigerators (2022–2026), solar-powered refrigerators (2026), cold boxes (2026), vaccine carriers (2026). https://www.unicef.org/supply/price-data
3. WHO PQS E003 refrigerators and freezers. https://extranet.who.int/prequal/immunization-devices/e003-refrigerators-and-freezers
4. Internal: `../addon-design.md`, `../cost-reevaluation.md`, `../models/addon_sim.py`, `../models/cost_model.py`.

## Figures (`figures/`)

**3D renders**

| File | View |
|---|---|
| `3d-hero.png` | Add-on fitted to a domestic fridge |
| `3d-cassette.png` | Exploded cassette |
| `3d-charge.png` | Charging |
| `3d-outage.png` | Outage |
| `3d-controller.png` | Controller |
| `3d-chest.png` | Chest-fridge variant |

**Charts and diagrams**

| Figure | File |
|---|---|
| 1 Value of stored cold | `fig01_pivot_value_of_cold.png` |
| 2 72 h outage | `fig02_outage_72h.png` |
| 3 Time in range | `fig03_time_in_range.png` |
| 4 Design iteration | `fig04_design_iteration.png` |
| 5 Freeze-lockout rule | `fig05_freeze_lockout.png` |
| 6 Kit sizing | `fig06_kit_sizing.png` |
| 7 Cost benchmark | `fig07_cost_benchmark.png` |
| 8 Operating cycle | `fig08_operating_cycle.png` |
| 9 Design point | `fig09_design_point.png` |
| 10 Architecture | `fig10_architecture.png` |
| 11 Firmware states | `fig11_firmware_states.png` |
| 12 Comparison matrix | `fig12_comparison_matrix.png` |
| 13 Proof plan | `fig13_validation_plan.png` |
| 14 Bench prototype | `fig14_bench_prototype.png` |
| 15 Impact framework | `fig15_impact_framework.png` |
| 16 Microgrid roadmap | `fig16_microgrid_roadmap.png` |
