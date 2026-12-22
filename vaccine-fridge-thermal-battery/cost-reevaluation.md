# Cost Re-evaluation from First Principles

2026-11-24. Model: `models/cost_model.py` (output in `models/cost_model_output.txt`).

**Evidence labels**
- **UNICEF:** UNICEF Supply Division price data. These are FCA unit prices that exclude installation and options.
- **RETAIL:** a 2026 retail web listing, usually a single listing.
- **ASSUME:** an engineering estimate with no price found. Each one needs a quote.

Thermal sizing reuses `tbm_model.py`, which assumes host parameters and a constant 43 °C design ambient. Safety requirements were held fixed throughout: +2 to +8 °C, and air or surfaces facing product never below +1 °C. Cost was the only thing allowed to move.

---

## 1. Verdict

| Architecture | 24 h tier | 72 h tier | Below $200? |
|---|---|---|---|
| **A0** Self-charging TBM lid (current design) | $526–1,338 | $541–1,446 | **No.** The DC compressor and controller alone cost $200–280. |
| **A1** Passive cassette lid, packs frozen in an existing freezer | $148–580 | $177–796 | Only at the low end, and only if freeze safety is solved. |
| **A2** In-cabinet retrofit ice lining, charged by the host compressor | **$40–195** | $49–263 | **Yes on parts cost for 24 h.** Not yet shown to be safe or to recharge for 72 h. |
| **B** LFP battery + inverter running the host | $481–1,282 | $769–2,011 | No |

- **The $660 figure holds up for the current design.** The bottom-up total for A0 is $526–1,446, which matches the earlier $664–1,470.
- **The current design can't reach $150–200.** The refrigeration hardware (compressor, condenser, evaporator and refrigerant work) costs $315–570 installed.
- **A sub-$200 price is possible only by removing that hardware,** which leaves two options:
  - **A2:** borrow the host fridge's own evaporator and compressor.
  - **A1:** borrow an existing freezer, as a shared charging point.
- **Neither option yet delivers 72 h of protection that is as safe.** A2 is limited by how much spare capacity the host compressor has and by the cabinet volume the ice takes up. A1 is limited by freezer capacity and by the risk of freezing the vaccines.
- **The real price floor to beat is a prequalified long-range cold box.** These cost **$96–128**, or **$205–239** for freeze-preventive models. They protect only 15–25 L of stock and rely on staff moving vaccines and following procedures.

---

## 2. Thermal basis (shared by all architectures)

| Quantity | Value | Basis |
|---|---|---|
| Usable latent heat per 0.6 L water pack | 0.047 kWh_th | 0.6 kg × 334 kJ/kg × 0.85 utilisation |
| H2 chest fridge cabinet load at 43 °C | 19.3 W_th | UA 0.5 W/K (assumed) |
| H1 domestic upright load at 43 °C | 38.7 W_th | UA 1.0 W/K (assumed) |
| External store (A0, A1), H2 | 24 h: 0.77 kWh_th, 9.8 kg ice, 17 packs. 72 h: 2.32 kWh_th, 29.4 kg, 49 packs. | Includes 13 W of module shell loss |
| In-cabinet store (A2), H2 | 24 h: 0.46 kWh_th, 5.9 kg, 10 packs. 72 h: 1.39 kWh_th, 17.6 kg, 30 packs. | No shell loss, so 40% less ice |
| In-cabinet store (A2), H1 | 24 h: 0.93 kWh_th, 11.8 kg, 20 packs | |
| +5 °C PCM alternative, external store, H2 | 72 h: 52 kg, 68 L | Not recommended: about 3× the cost per kWh_th and needs a fan |

Backup times above are at a constant 43 °C. With a daily ambient swing of 26–43 °C, the A0 72 h store lasted 96 h in the earlier simulation.

---

## 3. Bill of materials, current design (A0, 72 h)

| Item | Qty | Low | High | Source | Necessary? |
|---|---|---|---|---|---|
| DC compressor + controller (Secop BD35F class) | 1 | $200 | $280 | RETAIL | Only if no other cold source exists |
| Condenser + fan | 1 | $25 | $50 | ASSUME | Same |
| Evaporator plates (reduced from 11 to 1–3) | 1 | $40 | $120 | ASSUME | Same |
| Refrigerant work (capillary tube, drier, brazing, charge) | 1 | $30 | $80 | ASSUME | Same |
| AC/DC power supply | 1 | $20 | $40 | ASSUME | Same |
| Insulated replacement lid | 1 | $60 | $180 | ASSUME | Only if the store is external |
| Wax actuator (greenhouse vent-opener cylinder) | 1 | $25 | $65 | RETAIL | Only if the store is external |
| Damper flap and frame | 1 | $8 | $20 | ASSUME | Only if the store is external |
| Downcomer duct and diffuser | 1 | $8 | $25 | ASSUME | Only if the store is external |
| Water packs, 0.6 L | 49 | $20 | $122 | ASSUME | **Yes** |
| 30-day temperature recorder | 1 | $22.50 | $22.50 | UNICEF | Usually already present |
| Installation by a refrigeration technician | 1 | $40 | $120 | ASSUME | Only if refrigerant work is involved |
| Logistics, duty and margin on hardware | | ×1.15 | ×1.35 | ASSUME | |
| **Installed total** | | **$541** | **$1,446** | | |

### What is necessary, and what is complexity

Strictly necessary for medical safety in every architecture:
- **The storage medium.**
- **A defined, limited coupling between the cold store and the product.** This could be the damper, a baffle, or conditioning of the packs.
- **A freeze-protection mechanism.**
- **Temperature monitoring with an alarm.** Most PQS sites already have a 30-day recorder.

Complexity that can be removed:
- **The dedicated refrigeration circuit** (compressor, condenser, evaporator, refrigerant work and a refrigeration technician for installation). This is $315–570 plus $40–120 of installation, or about 75% of the A0 cost. It is only justified where no other cold source is available, or where the module must convert a mains fridge to solar.
- **Eleven evaporator plates.** One to three plates are enough at 100 W_th of charging.
- **The external lid, damper and downcomer**, if the store can sit inside the cabinet (A2). A conduction baffle replaces the gravity loop.
- **A separate controller.** The compressor's own electronic unit can do the job in A0.
- **The PV kit.** It is optional, and only needed where there is no grid.
- **Pumps and liquid plumbing.** The design never had any; heat moves by refrigerant and by air.

---

## 4. Simplified architectures

### A1. Passive cassette with shared charging

The lid holds the ice packs but has no refrigeration of its own. The packs are frozen in the facility's existing ice-pack freezer, or at a district hub, and two sets rotate.

- **Cost:** $148–580 (24 h) or $177–796 (72 h). The water packs dominate, because two full sets are needed.
- **Fatal problem without a fix: the packs come out of the freezer at about −18 °C.** With the damper open, the air returned to the cabinet would be about **−10.6 °C**, which is unsafe. Air stays above +1 °C only once the store is at about −1 °C or warmer:

  | Store temperature | Air returned to cabinet |
  |---|---|
  | −18 °C | −10.6 °C (unsafe) |
  | −5 °C | −1.5 °C (unsafe) |
  | −1 °C | +1.2 °C |

- **Fix, option 1: condition the packs.** Warm them to 0 °C before loading, which takes about 36 minutes per pack in still 30 °C air. This is standard cold-box practice [VERIFY: WHO conditioning guidance], but it depends on staff doing it every time.
- **Fix, option 2: a freeze guard.** A bimetal or low-melting-point wax element would close the vent when the returned air drops below +2 °C. No such off-the-shelf part was found, so it needs development.
- **Freezer capacity.** Refilling after a 72 h outage needs about 29 kg per day of ice-making capacity. That figure isn't on the UNICEF price sheets; mains freezers cost $565–1,362 [VERIFY freezing capacity].
- **Bottom line:** this is essentially a fixed-in-place cold box with an automatic vent. It must beat the $205–239 freeze-preventive cold box on capacity or labour.

### A2. In-cabinet retrofit ice lining (integration with existing refrigeration)

Water packs are clipped against the host fridge's evaporator walls behind a thin insulating baffle, and the fridge's own compressor freezes them. A two-probe thermostat charges on the pack temperature and stops if the cabinet air falls below +3 °C. There is no compressor, refrigerant work, external enclosure or damper. In effect, it is an ice-lined refrigerator made in place.

- **Cost:** $40–195 (24 h) or $49–263 (72 h).
- **Recharge depends on spare compressor capacity, which is an assumption.** With the assumed 60 W_th compressor on H2:

  | Tier | At 32 °C ambient | At 43 °C ambient |
  |---|---|---|
  | 24 h store | 10 h | 14 h |
  | 72 h store | 30 h | 41 h |

  So 72 h of backup works for occasional multi-day outages, but cannot be refilled within one day. On H1 at 43 °C, even the 24 h store takes 39 h. Real compressor capacity is the deciding measurement.
- **Cold-ambient overcooling.**
  - Sizing the baffle for discharge (UA ≈ Q/5 K) means the cabinet floor while the ice sits at 0 °C is 5.0 °C at 43 °C ambient, but **1.4 °C at 15 °C ambient**.
  - That falls below +2 °C, so a low-ambient control is needed. Options include a cabinet low-limit that stops charging, a partial lining, or a variable-conductance baffle.
  - Prequalified ice-lined fridges solve this through PQS-tested design. A retrofit would have to prove its solution.
- **Volume loss.**

  | Host | 24 h tier | 72 h tier |
  |---|---|---|
  | H2 (100 L) | 7% of the cabinet | 22% |
  | H1 (150 L) | 10% | 29% |

  Less storage space is a real cost.
- **Scope.**
  - Pointless on prequalified mains fridges that are already ice-lined. Most PQS mains fridges are ice-lined or long-holdover designs [VERIFY model by model].
  - Modifying a prequalified fridge may also void its prequalification.
  - The viable market is therefore **non-PQS domestic and pharmacy fridges**, each needing a fit kit matched to its evaporator layout.

---

## 5. Benchmarks (UNICEF price data, FCA, excluding installation)

| Option | Unit price | Year | Notes |
|---|---|---|---|
| PQS mains fridge, 30–60 L (Haier HBC-79) | $1,205–1,320 | 2026 | Mostly ice-lined or long-holdover class [VERIFY type] |
| PQS mains fridge, 60–120 L (Haier HBC-80) | $768–943 | 2025 | Cheapest 60–120 L row |
| PQS mains fridge, 60–120 L (ZK Meiling YC-125EW) | $1,350–1,650 | 2026 | |
| PQS mains fridge, 60–120 L (Godrej GHR 120 AC) | $1,615–1,715 | 2026 | |
| PQS mains fridge, 60–120 L (Haier HBC-120) | $2,542–2,657 | 2026 | |
| Sure Chill GVR 99 Lite (mains, 60–120 L) | $1,100–1,295 | 2024 | Not listed in 2025 or 2026 |
| SDD fridge, <60 L (Aucma CFD-50 SDD) | $2,725–2,875 | 2026 | Price includes "EMS level two" (assumed to be equipment monitoring). Whether the PV array is included is not stated [VERIFY]. |
| SDD fridge, 60–120 L (Haier HTC-120) | $3,937–4,417 | 2026 | |
| SDD fridge, ≥120 L (Haier HTC-240) | $4,349–4,829 | 2026 | |
| Long-range cold box, 15–25 L (AOV, APEX, Blow Kings, Nilkamal) | $96–128 | 2026 | Cold life not on the price sheet [VERIFY on PQS sheet] |
| Freeze-preventive long-range cold box, 15–25 L (Qingdao LEFF) | $205–239 | 2026 | |
| Freeze-free vaccine carrier, 1–2 L | $19–45 | 2026 | |
| 30-day temperature recorder (LogTag Vaxtag) | $22.50 | catalogue | |
| LFP battery + inverter backup (model) | $481–1,282 (24 h); $769–2,011 (72 h) | 2026 | Needs a 1,000–1,200 W inverter; retailers say 600 W units cannot start fridge compressors |

### How each candidate compares

- **A0 (current design, $0.5–1.4k)** costs 40–100% of a new prequalified ice-lined fridge ($0.77–2.7k) and isn't prequalified. That is a weak position. It only clearly beats SDD fridges ($2.7–4.8k) when it is used to convert a mains fridge to solar.
- **A2 ($40–263)** is an order of magnitude cheaper than replacing the fridge. It is cheaper than battery backup, and comparable to a cold box. Unlike a cold box, it protects the whole cabinet automatically. Its weaknesses are that it is unvalidated and fridge-specific.
- **A1 ($148–796)** overlaps with freeze-preventive cold boxes. The gains are automation and larger capacity, at the cost of a freeze guard that hasn't been developed.

---

## 6. Is $150–200 achievable at equivalent protection?

**24 h tier: plausibly yes, with A2 on a non-PQS fridge.** The parts cost is $40–195. Four conditions must all hold:
1. The host compressor has at least about 35 W_th of spare capacity at the site's maximum ambient.
2. A low-ambient control keeps the cabinet above +2 °C down to the site's minimum ambient.
3. The baffle keeps surfaces facing the product at or above +1 °C.
4. A volume loss of about 7–10% is acceptable.

None of these has been measured.

**72 h tier: not demonstrated.**
- **A2** reaches $49–263, but its recharge (30–41 h of compressor time) and volume loss (22–29%) fall short of what the self-charging module offers.
- **A1** reaches $177 only with the cheapest packs and an existing freezer. It also depends on conditioning or a freeze guard that doesn't yet exist.
- I would not claim 72 h of protection at equal safety below $200 on current evidence.

**What would change the verdict**
- **Measured compressor capacity and evaporator wall temperatures** on two or three real domestic fridges. If spare capacity is above 60 W_th, the 72 h A2 store recharges in under a day.
- **A quote for durable 0.6 L packs at under $0.60.** Packs are the largest cost line in A1 and A2. No price for prequalified 0.6 L packs was found; the only quoted coolant pack, a 0.3 L unit, was $6.99.
- **A validated low-temperature freeze guard,** which would make A1 viable.

---

## 7. Recommendation

1. **Reposition the product.** Lead with **A2, a retrofit lining kit for non-PQS domestic and pharmacy fridges, 24 h tier, below $200.** Keep A0 only as a premium "solar conversion" option.
2. **Cheapest next test (under $150).**
   - On one domestic fridge, measure evaporator wall temperature and compressor run-time.
   - Clip in 10 water packs behind a 10 mm foam baffle and use a $15 two-probe thermostat.
   - Log cabinet air, a vial next to the baffle, and the pack core, at 25 °C and 15 °C room temperature.
   - **Pass:** the vial stays at or above +2 °C, the packs refreeze within 14 h, and a 24 h power-off holdover keeps the cabinet at or below +8 °C.
3. **Get quotes** for 0.6 L packs, a low-temperature wax or bimetal element, and a two-probe controller.

## Sources

- UNICEF, Mains-powered refrigeration systems price data (2022–2026 tables; last updated December 2025 and 2026 editions): https://www.unicef.org/supply/documents/mains-powered-refrigeration-systems-price-data and https://www.unicef.org/supply/media/26011/file/Mains-powered-refrigeration-systems-price-data-2022-2026.pdf
- UNICEF, Solar-powered refrigeration systems price data (2026 table last updated September 2026): https://www.unicef.org/supply/documents/solar-powered-refrigeration-systems-price-data and https://www.unicef.org/supply/media/26006/file/Solar-powered-refrigerator-systems-pricing-2022-2026.pdf
- UNICEF, Cold boxes price data 2026 (December 2025): https://www.unicef.org/supply/documents/cold-boxes-price-data
- UNICEF, Vaccine carriers price data 2026: https://www.unicef.org/supply/media/24616/file/Vaccine-carriers-price-data-2026.pdf
- UNICEF Supply Catalogue, temperature monitoring devices (LogTag Vaxtag 30DTR, $22.50): https://supply.unicef.org/all-materials/cold-chain-equipment/temperature-monitoring-devices.html
- Secop BD35F retail listings: https://www.appliancepartsgroup.com/products/secop-bd35f-compressor-r134a-12-24v-dc-51-15-277-4-btu-hr.html ; https://mccombssupply.com/secop-bd35f-direct-current-dc-mobile-compressor-12-24v-r134a-1101z0200/
- 12 V 100 Ah LFP price, Mach1 Lithium cost guide (2026): https://mach1lithium.com/blogs/power-tools/lithium-battery-cost
- Greenhouse vent-opener replacement cylinder, Grandio ($25): https://grandiogreenhouses.com/products/grandio-auto-roof-vent-opener
- Inverter surge guidance (seller listing): https://www.amazon.com/Inverter-600Watt-Control-Outlets-Emergency/dp/B07J4ZXVTS
- WHO PQS E005 coolant packs (no 0.6 L price found; 0.3 L Thermos pack $6.99): https://extranet.who.int/prequal/immunization-devices/imd-listing-products-e005
