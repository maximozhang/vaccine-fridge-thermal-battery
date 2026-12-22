# Battery-free outage mode: options and design path

*Research pass, 2026-12-21. Concept stage; nothing built or measured.*

**Evidence labels.** [MODEL] = result from `models/low_power_sweep.py` or `models/low_power_holdover.py` (assumed fridge parameters, synthetic weather and outages). [SOURCE] = cited datasheet or paper (accessed 2026-12-21). [CALC] = our arithmetic from cited inputs. [ASSUMPTION] = not yet sourced or measured.

## Question

Can the add-on ride through a 72 h outage without a chemical battery, keeping its electronics (probes, alarm, logging, control)? If so, which air mover and which energy store, and what design work comes next?

## Answer

**Partly.** A truly battery-free version (lithium-ion capacitors only) works only if the outage electrical budget is under about 1 Wh. In the model that happens only with fan-free natural-draft airflow plus a latching damper, and that is enough cooling power only for a chest fridge with three cassettes. Domestic fridges in hot climates still need forced air at about half of today's airflow. That needs about 6 Wh per outage: one or two heat-tolerant LFP or LTO cells, not supercapacitors.

The biggest lever is not the energy store. It is cutting the cassette's airflow resistance from about 12 Pa to 1–2 Pa or less, and the controller's standby power from an assumed 150 mW to about 5 mW. Those two changes cut today's 23–40 Wh outage budget by roughly 4–100×.

## 1. What the outage budget is made of [MODEL]

Worst single outage (72 h, ambient 26–43 °C daily), energy counted until holdover ends:

| Design | Domestic, 2 cassettes | Chest, 1 cassette | Chest, 3 cassettes |
|---|---|---|---|
| Today: 0.6 W fan, 150 mW controller | 40.3 Wh | 22.9 Wh | 38.1 Wh |
| Today's fan with a 5 mW controller | 34.9 Wh | 17.3 Wh | 27.8 Wh |
| Fan at 1/2 speed (~75 mW), 5 mW controller | 5.3–5.8 Wh | 2.8–3.0 Wh | 4.3–5.3 Wh |
| Fan at 1/3 speed (~30 mW), 5 mW controller | fails at peak load (conservative case) | 1.3–1.4 Wh | 2.2–3.0 Wh |
| Natural draft + latching damper, 5 mW controller | fails | fails at 3 W/K/cassette; works at 4 W/K | 0.36 Wh |

Ranges span the optimistic case (fin heat transfer fixed) and the conservative case (fin heat transfer falling with airflow, UA ∝ f^0.5). Controller standby alone: 150 mW × 72 h = 10.8 Wh vs 5 mW × 72 h = 0.36 Wh.

*Correction (2026-12-21, from `models/failure_modes.py`):* the first version of this table listed 34.9 / 17.3 / 27.8 Wh as "today's" design, but those runs used the 5 mW controller. With the 150 mW controller, counted until holdover ends, today's design needs 40.3 / 22.9 / 38.1 Wh. That is more than the installed 2 × 18650 cells per cassette (assumed 20 Wh) in the domestic and one-cassette chest cases.

## 2. The binding limit is peak cooling power, not stored cold [MODEL]

- Below a threshold airflow, the cassette cannot deliver the hottest afternoon's load at 43 °C. The vial passes +8 °C within the first 3–10 h even though most of the ice remains. The failure is a cliff, not a gradual loss.
- Threshold airflow per cassette (conservative case):

  | Fridge | Enough | Not enough |
  |---|---|---|
  | Domestic, 2 cassettes | 6 W/K (~5 L/s) | 4 W/K |
  | Chest, 1 cassette | 4 W/K (~3.3 L/s) | 3 W/K |
  | Chest, 3 cassettes | 2 W/K | – |

- Above the threshold, holdover is set by ice mass: about 39 h for 2 domestic cassettes and more than 72 h for 3 chest cassettes, unchanged from today.
- Spreading the duty over more cassettes is the strongest way to make low-power airflow work, because it adds fin area and airflow in parallel.
- Freeze safety: slower air leaves the ice colder. In the sweeps, outlet air hit the +2 °C lockout more often at low flow, but with 0 minutes of vial below +2 °C. With 3 chest cassettes, raising bypass from 35% to 50% removed all lockouts at no loss of holdover.

## 3. Air movers [SOURCE + CALC]

Air power = flow × pressure drop. Today's cassette (≈12 Pa at 10 L/s, estimated) needs about 120 mW of air power, so the 0.6 W fan is about 20% efficient. A 30–75 mW fan at 3–5 L/s needs a cassette with **about 1–2 Pa** pressure drop.

| Option | Data | Verdict |
|---|---|---|
| Slow 80–92 mm BLDC fan | Noctua NF-A9 FLX: 11.9 L/s at 1050 rpm, 10.2 Pa at 1250 rpm, 0.84 W max ([infosheet](https://cdn.noctua.at/media/noctua_nf_a9_flx_infosheet_en_web.pdf)). Cube-law estimate at 5 L/s: ~18 mW at ~1.2 Pa [CALC, unverified]. Small fans need a minimum start voltage, so the cube law breaks at low speed ([NMB](https://nmbtc.com/white-papers/dc-brushless-cooling-fan-behavior/)). | **Lead forced-air option**, only with a low-resistance cassette. Bench-test real power and start voltage. |
| Natural draft (cold air falling) | Q = Cd·A·√(2gHΔT/T), Cd ≈ 0.6–0.7 ([WBDG](https://legacy.wbdg.org/resources/natural-ventilation), [NISTIR 4588](https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir4588.pdf)). At H = 0.3 m, ΔT = 5 K: ~0.21 m/s and ~0.07 Pa of drive, so ~240 cm² of open area for 5 L/s [CALC]. Laminar friction in 6 mm fin gaps at 0.2 m/s is ~0.2 Pa, which exceeds the drive [CALC]. | **Zero power**, but needs a chimney-style cassette with wide (≥10 mm) vertical channels. Capacity likely 2–4 W/K per cassette [ASSUMPTION]. Enough only for low-load fridges with several cassettes. |
| Piezo fans | Lab fans: up to ~0.5 L/s and ~6 Pa at 10–45 mW ([Kimber et al. 2009](https://docs.lib.purdue.edu/cgi/viewcontent.cgi?article=1146&context=coolingpubs)); commercial blade 0.94 L/s at 32 mW ([STEMINC](https://www.steminc.com/PZT/en/piezoelectric-fan-blade-60-hz), maker claim). | **Downgraded.** Would need 5–10 per cassette against under 3 Pa. Useful only for local stirring. |
| Ionic wind, synthetic jets, piezo microblowers | Need kV supplies (ozone) or multi-watt drive; microblower ≈0.012 L/s ([Murata](https://www.murata.com/en-us/products/mechatronics/fluid/overview/lineup/microblower_mzb1001t02)). | **Rejected.** |
| Latching damper (for natural draft) | Latching solenoid ~0.4 J per switch ([Geeplus](https://www.geeplus.com/latching-solenoids/), 8.4 W × ~50 ms pulse [CALC]); SMA wire ~0.9 J per switch ([Dynalloy](https://dynalloy.com/technical-data-wires/)). Up to ~90 switches per outage [MODEL] = ~0.03 Wh. | **Adopt.** Energy is negligible. |
| Harvesting (micro thermoelectric, low-ΔT Stirling) | Micro thermoelectric: mW-scale at 20–40 K, ~0.3% of the heat through it, and that heat leaks into the store. Low-ΔT Stirling: 1–10 mW, <0.1% efficient ([Imperial review](https://spiral.imperial.ac.uk/server/api/core/bitstreams/cd98b689-8a07-4eda-9827-7d6f3d775ad5/content)). | **Downgraded.** Could trickle-charge a capacitor, but cannot run a fan. |

## 4. Energy stores [SOURCE + CALC]

| Store | Representative part | Fits budget | Problem |
|---|---|---|---|
| Lithium-ion capacitor (LIC) | Eaton HS1625-3R8227-R, 220 F, 3.8–2.2 V, ≈0.29 Wh, 12 µA leakage, rated −15 to +70 °C, $13–21 each ([Eaton](https://www.eaton.com/us/en-us/skuPage.HS1625-3R8227-R.html), [TME](https://www.tme.com/us/en-us/details/hs1625-3r8227-r/supercapacitors/eaton-electronics/)) | **≤ ~1 Wh** (2 cells ≈ 0.58 Wh, ≈$27) | ≈$45/Wh; needs a 2.2 V cutoff circuit; little margin at 70 °C. |
| EDLC supercapacitor | Maxwell BCAP3000, 3.8 Wh, 460 g, 8–12 mA leakage after 72 h ([datasheet](https://maxwell.com/wp-content/uploads/2022/11/3003483-EN.0_DS_3V-3000F-Cell-BCAP3000-P300.pdf)); life halves per +10 °C ([Abracon](https://abracon.com/uploads/resources/Supercapacitor-Lifetime-Explained.pdf)) | Small sizes only | **Rejected above ~1 Wh:** over 72 h, leakage on a large cell is about equal to its stored energy [CALC]. |
| LFP 18650 | 3.2 V 1.5 Ah ≈ 4.8 Wh, $7–11, charge 0–45 °C ([Batteryspace](https://www.batteryspace.com/LiFePO4-18650-Rechargeable-Cell-3.2V-1500-mAh-4.8Wh-7.5A-Rate.aspx)) | **3–10 Wh** | Still a battery, but safer and more heat-tolerant than NMC; $1.4–2.2/Wh. |
| LTO 18650 | 2.4 V 1.3 Ah ≈ 3.1 Wh, $15, >3000 cycles ([Batteryspace](https://www.batteryspace.com/LTO-1865-Rechargeable-Cell-2.4V-1300-mAh-39A-rated-3.12Wh.aspx)) | 3–10 Wh | No 40–45 °C calendar-life data found; vendor storage limit ≤45 °C. |
| NMC 18650 (today) | Samsung 35E ≈ 12 Wh, ≈$5 | – | Estimated ~65% capacity after 1 year at 40 °C, 100% charge ([Battery University](https://www.batteryuniversity.com/article/bu-808-how-to-prolong-lithium-based-batteries), secondary). |

**Placement trick [CALC]:** mount the store inside the fridge cabinet, which is held at +2 to +8 °C even through outages, instead of in the plug-in box at up to +43 °C. With life halving per +10 °C, moving from 43 °C to about 5 °C is roughly a 14× life gain for capacitors, and it removes most heat aging for lithium cells. LFP charging at 2–8 °C must stay at low current (datasheet charge window 0–45 °C). LICs can charge across −15 to +70 °C.

**Prior art:** no vaccine fridge or medical data logger using supercapacitors for outage ride-through was found. That is not proof none exists.

## 5. Ranked options

| Rank | Architecture | Outage budget | Store | Works for (model) |
|---|---|---|---|---|
| 1 | **Chimney cassette + latching damper + 5 mW controller** | ≈0.4 Wh | 2 × LIC, **no battery** | Chest fridge with 3 cassettes; chest with 1 cassette only if natural draft reaches ≈4 W/K |
| 2 | **Same chimney cassette + slow fan boost (≈30–75 mW)** | ≈1.4–6 Wh | 1–2 LFP or LTO cells, inside the cabinet | All tested fridges, including domestic with 2 cassettes |
| 3 | Today's fan + LFP instead of NMC, 5 mW controller | ≈17–35 Wh | 4–8 LFP | All, but most cells and cost |

Recommendation: **one cassette platform built for low airflow resistance, sold in two variants.** The battery-free variant (option 1) for chest fridges and multi-cassette kits; the fan-boost variant (option 2) for domestic fridges. The same low-resistance cassette also cuts fan energy in option 2.

## 6. What was falsified or downgraded

- "A supercapacitor can simply replace the 20 Wh battery": **falsified.** Above ~1–3 Wh, supercapacitor leakage and cost rule it out.
- Piezo fans as the main air mover: **downgraded** (too little pressure and flow).
- Ionic wind, synthetic jets, microblowers: **rejected.**
- Harvesting to run a fan: **downgraded** (power far too low; adds heat leak).
- Natural draft for domestic fridges: **downgraded** (fails at peak afternoon load in the model).
- The 150 mW controller standby assumption: identified as a leading energy sink; it must be designed down to ≤5 mW.

## 7. Design work path

1. **Measure the airflow resistance of today's cassette** (pressure drop at 2–10 L/s; a drinking-straw manometer or a $30 differential-pressure sensor) and the real input power and start voltage of one quiet 92 mm fan at 3–6 V. *Decides whether 30–75 mW is real.*
2. **Redesign the cassette for low resistance:** vertical fins at ≥10 mm spacing, inlet at the top and outlet at the bottom (chimney), ≥200 cm² open area, damper on the outlet. Targets: ≤1–2 Pa at 5 L/s with a fan; ≤0.1 Pa for natural draft.
3. **Bench test natural draft:** frozen redesigned cassette in a fridge at 25 and 43 °C room temperature, damper open, no fan. Measure delivered cooling (W) and outlet temperature. **Gate:** ≥3–4 W/K per cassette means the battery-free chest variant goes ahead; below that, only the fan-boost variant does.
4. **Low-power controller:** an ultra-low-power microcontroller in outage mode, e-paper display (holds an image with no power), probes sampled once a minute, radio only when mains is on. Target ≤5 mW average, measured with a current logger over 24 h.
5. **Store:** 2 × 220 F LIC for the battery-free variant; one LFP 18650 for the fan-boost variant; both mounted inside the cabinet. Test LIC leakage at 5 °C and 43 °C.
6. **Update the model:** replace the fixed-airflow assumption with natural-draft physics (flow ∝ A√(HΔT)) and fin friction, then rerun every fridge case.
7. **Keep a passive backup:** a wax actuator in parallel with the damper that opens above ~+7 °C if the electronics fail, so outage cooling still happens with an empty store. Check its freeze margin on the bench.

## 8. Largest remaining uncertainty

How much cooling a natural-draft or slow-fan cassette actually delivers, which depends on its real airflow resistance and fin heat transfer at very low air speed. The model uses estimated values. Real fridge heat leak (UA) remains the other open input, and it sets which variant each fridge needs.
