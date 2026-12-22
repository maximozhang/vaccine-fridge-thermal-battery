# Failure modes and techno-analysis: battery fan cassette vs chimney cassette

*2026-12-21. Concept stage; nothing built or measured.*

**Systems compared**

- **System A, baseline (today's design, `addon-design.md`).** Battery-powered fan cassette.
  - A 0.6 W discharge fan pushes cabinet air over the ice, with a bypass and a diffuser.
  - Power comes from 2 × 18650 NMC cells per cassette, in the plug-in controller box outside the fridge.
  - The controller is ESP32-class and draws an assumed 150 mW.
- **System B, candidate (`low-power-outage-mode.md`, option 1).** Chimney cassette with a latching flap.
  - Cold air falls out of a bottom flap by itself. A latching solenoid opens and closes the flap.
  - A wax actuator in parallel opens the flap above about +7 °C with no power.
  - A 5 mW controller runs from 2 × 220 F lithium-ion capacitors (LICs, about 0.58 Wh), mounted inside the cabinet.

**Evidence labels**

- [MODEL]: `models/failure_modes.py`, output in `models/failure_modes_output.txt`. Assumed fridge parameters, synthetic weather and outages. Each failure is injected for the whole run.
- [SOURCE]: a cited datasheet or document.
- [ASSUMPTION]: not yet sourced or measured.
- [JUDGEMENT]: engineering judgement, no model behind it.

**Model choices for System B**

- Natural draft of 4 W/K per cassette at a 5 K cabinet-to-ice difference, scaling as √ΔT.
- Fin heat transfer scaled as 6 W/K × (4/12)^0.5.
- 35% outlet mixing (bypass).
- Wax actuator opens at +7 °C and closes at +5 °C.

The 3D model of both systems is `symposium/3d/system-comparison-3d.html`, with failure points marked.

## 1. Answer

**System B tolerates more failures, but only in the chest fridge it was designed for.** System A has broader performance margin and is more proven. B also adds one hazard of its own.

**Where B wins**

- In A, any one of five parts failing ends outage cooling within 2–4 h: the fan, the battery, the controller, the charger or the vial probe [MODEL].
- In B, the wax backup carries the same failures. Holdover is unchanged (≥72 h for a chest fridge with 3 cassettes) [MODEL].
- B has no chemical battery to age, swell or ship as dangerous goods.

**Where A wins**

- **Performance margin.** A keeps working with half its airflow. B fails within 4–5 h on the one-cassette chest and domestic fridges if its airflow halves (frost, blocked channels) [MODEL]. B's whole case rests on an untested number: natural draft of at least 3–4 W/K per cassette.
- **Freeze hazard.** B has a failure mode A doesn't. A flap jammed open in a cool room froze the vials for about 7,600 minutes in a week (chest fridge, 3 cassettes) [MODEL].
- **Plume risk.** B's cold outlet plume falls onto vials at the bottom of a chest fridge. The model can't see that (§5).
- **Space.** B takes more room: about 34% vs 24% of a 120 L chest cabinet.
- **Cost.** B costs more up front.

**Today's A is already short of energy, even before any part fails.** With the 150 mW controller, the energy needed until the ice runs out is larger than its own battery:

| Case | Energy needed | Installed |
|---|---|---|
| Chest fridge, 1 cassette | 22.9 Wh | 20 Wh |
| Domestic fridge, 2 cassettes | 40.3 Wh | 40 Wh |

After about a year at 40 °C in the plug-in box, holdover falls from 37–38 h to 26–28 h (the "NMC 65%" row in §3). This was an error in our earlier budget, now corrected in `low-power-outage-mode.md`.

**Recommendation [JUDGEMENT]: build a hybrid, not either system as it stands.**

- **Cassette.** Low-resistance chimney cassette with a latching flap and the wax backup, taken from B.
- **Airflow.** A slow boost fan (30–75 mW) running from LFP cells or LICs inside the cabinet, plus the 5 mW controller.
- **Why it works.**
  - With the fan working, it has A's margin.
  - With the fan, store or controller dead, it degrades to B's wax-driven natural draft. The B rows in §3 show what that delivers: no loss of holdover in a chest fridge with 3 cassettes, and 39–40 h elsewhere if draft reaches 4 W/K.
- **What it still needs.** A spring-return flap and a "flap open while mains is on" alarm, against the stuck-open freeze.

## 2. Failure-mode inventory (FMEA)

**Scoring**

- **S, severity** (1–10): 10 = vials frozen; 8 = holdover lost; 5 = holdover shortened; 2 = nuisance.
- **O, occurrence** (1–10): [JUDGEMENT] for a 5-year field life in hot, humid clinics. No field data exists.
- **D, detection** (1–10): 1 = detected and alarmed before harm; 10 = silent until the vials are damaged.
- **RPN** = S × O × D. Use it to rank risks within this table only; the scores are judgement, not data.

### System A: battery fan cassette

| ID | Failure point | Cause | Effect (model row in §3) | S | O | D | RPN | Mitigation |
|---|---|---|---|---|---|---|---|---|
| A2 | NMC cells lose capacity | Calendar aging at up to 43 °C in the plug-in box: about 65% capacity after a year at 40 °C, full charge ([Battery University BU-808](https://www.batteryuniversity.com/article/bu-808-how-to-prolong-lithium-based-batteries), secondary source) | Holdover 37–38 h → 26–28 h at 65%; 16–17 h at 40% | 5 | 8 | 6 | **240** | LFP cells; store inside the cabinet; capacity self-test |
| A1 | Discharge fan seizes or bearing wears | Condensation and frost in a 2–8 °C humid cabinet; long idle periods; dust | Outage cooling lost: holdover 2–4 h | 8 | 4 | 6 | **192** | Monthly fan self-test on mains; IP-rated fan; current-sense alarm |
| A5 | Vial probe P1 reads cold | Probe drift, glycol bottle moved, connector | Fan starts late; brief excursions above +8 °C (chest fridge, 3 cassettes: 77 min) | 6 | 4 | 7 | 168 | Cross-check P1 against P2; calibration check at commissioning |
| A4 | Controller or firmware crash | Brown-out, firmware fault, mains surge | Outage cooling lost: holdover 2–4 h | 8 | 3 | 5 | 120 | Watchdog; brown-out reset; surge protection |
| A8 | Vaccine boxes block the fan inlet or diffuser | User loading | Airflow halved: holdover drops only 1–4 h | 4 | 6 | 8 | 192 | Keep-clear guard; label |
| A7 | Charge fan or collar seal fails | Fan failure; collar gasket frost or tear | Cassette never freezes: holdover 2–6 h | 8 | 3 | 3 | 72 | P3 ice-core alarm ("cold store not charging") |
| A3 | Cell swelling or thermal runaway | Heat, abuse, cheap cells | Fire or smoke in the plug-in box | 10 | 1 | 9 | 90 | Protected cells, fuse, LFP |
| A6 | Outlet probe P4 fails | Lead damage | Freeze lockout lost. The well-mixed model shows no vial freezing, but outlet air reaches the vials unprotected | 7 | 3 | 8 | 168 | Plausibility check P4 vs P3 |
| A9 | Compressor relay welds closed | Contact welding at compressor inrush | Compressor never stops: cabinet freezes in hours | 10 | 2 | 4 | 80 | Wire the relay in series with the host thermostat (kept at a safe setting), so a welded relay hands control back to it; air-low alarm |
| A10 | Probe leads crushed in the lid seal | Lid closing on leads | Probe reads open or short; seal leaks | 5 | 4 | 3 | 60 | Flat flex leads; open/short detection |

### System B: chimney cassette, latching flap, LIC

| ID | Failure point | Cause | Effect (model row in §3) | S | O | D | RPN | Mitigation |
|---|---|---|---|---|---|---|---|---|
| B6 | Natural draft too weak | Frost on fins, channels blocked, real draft below design | Chest fridge, 3 cassettes: no loss. Chest fridge, 1 cassette, and domestic fridge: holdover 4–5 h at half airflow | 8 | 5 | 7 | **280** | Bench gate (≥3–4 W/K per cassette); fridge-type restriction; defrost plan |
| B7 | Cold plume falls onto vials (stratification) | Outlet air near +2 °C falls straight onto the bottom layer of vials in a chest fridge | **Not modelled** (one-node cabinet). Freeze risk to the bottom vials | 10 | 5 | 6 | **300** | Mixing plenum or wall-side outlet; vial baskets clear of the outlet; bench test with a thermocouple grid |
| B2 | Flap stuck open | Ice bridging the hinge, debris, wax link holding the flap open | Cool room, chest fridge with 3 cassettes: vials below +2 °C for 7,582 min a week. Hot room: no harm | 10 | 3 | 5 | **150** | Spring-return flap; one-way (push-only) wax link; P4 "outlet cold while mains on" alarm |
| B1 | Flap frozen shut | Condensation freezing the flap seal during charging | Outage cooling lost: holdover 2–4 h. The wax can't help, because it uses the same flap | 8 | 4 | 6 | **192** | Low-adhesion seal; heat-free release (flap opens away from the frost line); test pulse after each charge cycle |
| B3 | Latching solenoid fails to switch | Coil open, latch magnet weak, mechanism binding | Wax backup takes over (open above +7 °C). No freeze lockout while on wax | 5 | 3 | 5 | 75 | Position switch on the flap; self-test on mains |
| B4 | LIC store empty or aged | Leakage, aging, cutoff-circuit fault | Wax backup takes over: holdover unchanged in the model. Lost: logging, alarm and freeze lockout | 4 | 3 | 4 | 48 | Store inside the cabinet; capacity test on mains |
| B5 | Controller brown-out | LIC voltage sag at the solenoid pulse | Same as B4 | 4 | 3 | 4 | 48 | Size the pulse capacitor separately; brown-out reset |
| B8 | Wax backup drifts or too slow | Wax creep; tolerance ±1–2 K [ASSUMPTION] | Opens late (warm) or early (more lockouts) | 5 | 4 | 7 | 140 | Choose the wax grade with margin; bench calibration |
| B9 | Vial or outlet probe fault | As A5 / A6 | Model: wax masks a cold-reading P1 (no excursions) | 5 | 4 | 6 | 120 | As A5 / A6 |
| B10 | Charge fan or collar seal fails | As A7 | Cassette never freezes: holdover 2–5 h | 8 | 3 | 3 | 72 | As A7 |
| B11 | Compressor relay welds closed | As A9 | As A9 | 10 | 2 | 4 | 80 | As A9 |
| B12 | Probe leads crushed in the lid seal | As A10 | As A10 | 5 | 4 | 3 | 60 | As A10 |

**Reading the tables**

- **A's top risks are electrical and energy:** cell aging, fan seizure, probe drift. They are fixable with known parts (LFP, store inside the cabinet, fan self-test).
- **B's top risks are physical and unmodelled:** draft strength, plume freezing, stuck flaps. No part can fix them; only a bench test and geometry changes can.

## 3. Failure-injection results [MODEL]

Holdover is hours until the vial passes +8 °C in a 72 h outage at 26–43 °C (capped at 72). "Freeze" is minutes with vials below +2 °C over a week of daily 12 h shedding in a 13–23 °C room.

| Failure | A, chest ×3 | B, chest ×3 | A, chest ×1 | B, chest ×1 | A, domestic ×2 | B, domestic ×2 |
|---|---|---|---|---|---|---|
| Nominal | ≥72 | ≥72 | 36 | 40 | 37 | 39 |
| Discharge path stuck shut (fan seized / flap frozen) | 4 | 4 | 3 | 3 | 2 | 2 |
| Controller dead in outage | 4 | **≥72** | 3 | **40** | 2 | **39** |
| Energy store dead | 4 | **≥72** | 3 | **40** | 2 | **39** |
| Store aged (A: NMC 65%; B: LIC 80%) | ≥72 | ≥72 | 26 | 40 | 28 | 39 |
| Store badly aged (A: NMC 40%; B: LIC 50%) | 50 | ≥72 | 16 | 40 | 17 | 39 |
| Airflow halved | ≥72 | ≥72 | 32 | **5** | 35 | **4** |
| Vial probe reads 2 K cold | 4 (77 min warm) | ≥72 | 3 | 40 | 2 | 39 |
| Vial probe reads 2 K warm | ≥72 | ≥72 | 30 | 39 | 32 | 39 |
| Outlet probe failed (no lockout) | ≥72 | ≥72 | 36 | 40 | 37 | 39 |
| Flap stuck open (B only) | n/a | ≥72; **cool room: 7,582 min frozen** | n/a | 40 | n/a | 36 |
| Charge path failed | 6 | 5 | 3 | 2 | 3 | 2 |
| Relay welded on | freezes | freezes | freezes | freezes | freezes | freezes |

**Notes**

- **"Vial probe reads 2 K cold."** Holdover counts the *first* excursion. For A on the 3-cassette chest, that is several short excursions totalling 77 min. The other cases show long losses.
- **Relay welded on.** The model's compressor output is constant, so cabinet temperatures fall unrealistically far (the model is not valid below the evaporator temperature). The conclusion still holds: both systems freeze the cabinet within hours. It is a kit-introduced common failure, fixed by the series-wiring mitigation in A9.
- **Energy margin until holdover ends** (nominal, hot):

  | Case | A needs | A installed | A margin | B needs | B installed | B margin |
  |---|---|---|---|---|---|---|
  | Chest, 3 cassettes | 38.1 Wh | 60 Wh | ×1.58 | 0.36 Wh | 0.58 Wh | ×1.61 |
  | Chest, 1 cassette | 22.9 Wh | 20 Wh | **×0.87** | 0.20 Wh | 0.58 Wh | ×2.9 |
  | Domestic, 2 cassettes | 40.3 Wh | 40 Wh | **×0.99** | 0.20 Wh | 0.58 Wh | ×2.9 |

  B's store matters less than these margins suggest, because the wax keeps cooling going when the store is empty.

**System B sensitivity** to its two least certain inputs, nominal, hot outage [MODEL]:

| Draft per cassette | Chest ×3, 35% mix | Chest ×3, no mix | Chest ×1, 35% mix | Chest ×1, no mix |
|---|---|---|---|---|
| 2 W/K | ≥72 h | ≥72 h, but 2,526 min of lockout cycling | 4 h | 6 h |
| 3 W/K | ≥72 h | ≥72 h | **7 h** | 40 h |
| 4 W/K | ≥72 h | ≥72 h | 40 h | 39 h |
| 6 W/K | ≥72 h | ≥72 h | 39 h | 39 h |

**What the sensitivity shows**

- **The chest fridge with 3 cassettes is robust** to draft strength in the model.
- **The one-cassette case is a cliff** between 3 and 4 W/K.
- **Mixing trades heat delivery against freeze margin.** Without mixing, more heat is extracted per unit of air, which rescues the 3 W/K one-cassette case. The price is outlet air at about +2 °C: in the 2 W/K run it cycled the freeze lockout for 2,526 min, which is the plume risk B7.

## 4. Comparison from different perspectives

| Perspective | System A, battery fan | System B, chimney + flap + LIC | Edge |
|---|---|---|---|
| **Thermal performance, nominal** | ≥72 h (chest ×3); 36–37 h (chest ×1, domestic), limited by the battery | ≥72 h; 39–40 h, if draft ≥4 W/K | Even (B slightly better, because A runs short of battery) |
| **Performance margin** | Survives half airflow with ≤4 h loss | Loses everything at half airflow, except chest ×3 | **A** |
| **Graceful degradation** | Series chain: fan, battery, controller, charger and P1 each a single point of total loss | Wax backup covers controller, store, solenoid and probe faults; flap frozen shut is the only single point of total loss | **B** |
| **Freeze safety** | Bypass and diffuser mix the outlet air; no stuck-open mode; lockout needs P4 | Stuck-open flap can freeze vials in cool rooms; plume onto vials unmodelled; wax-mode has no lockout | **A** |
| **Kit electricity, outage** | 23–40 Wh per worst outage | 0.2–0.4 Wh | **B** |
| **Kit electricity, mains** | 150 mW controller: about 1.3 kWh/yr | Under 0.1 kWh/yr in standby [ASSUMPTION: radio duty-cycled]. Both share the charge-fan energy | B (small in absolute terms) |
| **Store aging and maintenance** | NMC at up to 43 °C: replace about every 1–2 years in hot climates to keep holdover [ASSUMPTION from BU-808]. 6 cells per 3-cassette kit | LICs at 2–8 °C. Life not sourced for this part; estimated about 14× the life at 43 °C (capacitor 10 °C rule) [ASSUMPTION] | **B** |
| **Safety** | Lithium cells in a mains box: low-probability, high-severity fire risk | About 0.58 Wh of LIC: negligible fire energy. New mechanical risk: pinch point at the flap | **B** |
| **Shipping and logistics** | Li-ion cells shipped in equipment: dangerous goods, UN3481 [VERIFY current IATA/IMO rules] | LICs: UN3508 covers asymmetric capacitors above 0.3 Wh. Each 220 F cell is about 0.29 Wh, likely below the threshold [VERIFY] | **B** |
| **Vaccine space used** (120 L chest, 3 cassettes, outer volume) | 3 × 10.2 L = 30.6 L, **about 24%** | 3 × 14.1 L = 42.2 L, **about 34%** | **A** |
| **Upfront cost** (3-cassette kit) | About $235 installed (`addon-design.md` §4) | About $290–470 installed: see the bill of materials (BOM) below | **A** |
| **10-year cost of ownership** | About $235 + 5–9 cell replacements ($15–30 of cells each plus a service visit) [ASSUMPTION] | About $290–470 + flap and wax service [ASSUMPTION] | Even to B; depends on visit cost |
| **Manufacturability** | Standard fans and cells; few tolerances | Flap seal, hinge and frost behaviour need tooling and testing; more parts per cassette | **A** |
| **Fridge coverage** | Chest and domestic direct-cool fridges | Chest fridges with several cassettes; domestic only as the fan-boost variant | **A** |
| **Monitoring during an outage** | Display and alarms while the battery lasts | E-paper keeps showing status with no power; logging while the LIC lasts. Wax mode has no alarms | Even |
| **User burden** | Keep fan inlet clear; battery service | Keep the outlet area clear; flap check | Even |
| **Evidence maturity** | Fan-forced ice discharge is ordinary engineering | Natural-draft capacity untested; plume behaviour unknown | **A** |
| **Prior art and novelty** | Close to fan-forced cold-storage plates and ice-lined fridges | Close to iceboxes and ice-cooled rail cars (gravity air); thermostatic vent openers. Not Sure Chill's water-density claim, but novelty unverified | Neither clearly novel |
| **Environmental** | Cells to dispose of every 1–2 years | Little battery waste | **B** |

### Bill of materials: B vs A, per 3-cassette kit [ASSUMPTION unless cited]

| Change | Low | High |
|---|---|---|
| Remove 3 discharge fans, bypasses and diffusers | −$7.50 | −$18 |
| Remove 6 NMC cells and charger | −$14 | −$28 |
| Add 2 × 220 F LICs ([Eaton/TME listing](https://www.tme.com/us/en-us/details/hs1625-3r8227-r/supercapacitors/eaton-electronics/), $13–21 each) | +$26 | +$42 |
| Add LIC charge and cutoff circuit | +$2 | +$4 |
| Add 3 latching solenoids | +$9 | +$36 |
| Add 3 wax actuators (low: automotive-type wax element; high: $25 greenhouse opener) | +$12 | +$75 |
| Add 3 flaps, hinges, springs and seals | +$3 | +$9 |
| Larger chimney shells (+38% volume) | +$6 | +$15 |
| E-paper display instead of an LCD | +$6.50 | +$12 |
| **Net BOM change** | **about +$43** | **about +$147** |

Installed, with the ×1.3–1.6 markup, B adds about $55–235. That puts it at about $290–470, central about $340–380.

## 5. What the model can't see (largest gaps)

1. **Stratification (B7).** The cabinet is one well-mixed node.
   - In a chest fridge, cold outlet air sinks and pools at the bottom, where vials sit.
   - A's fan and diffuser mix it; B relies on a passive plenum.
   - The model's "0 min vial freeze" for B is therefore *optimistic*.
2. **Natural-draft physics.** B's airflow uses a simple √ΔT law with an assumed 4 W/K design point. It leaves out:
   - fin friction at very low speed;
   - flap pressure loss;
   - the effect of frost on the channels.
3. **Frost and condensation on moving parts** (A1, B1, B2). These are the most likely field failures of both systems, and they can't be modelled from first principles. They need a humid-cabinet soak test.
4. **Field occurrence rates.** All O scores are judgement.

## 6. What was learned, falsified or downgraded

- **Learned: B's real advantage is the passive wax fallback and the latching flap, not removing the battery.** Both can be added to a fan cassette, so the hybrid gets most of B's fault tolerance and keeps A's margin.
- **Learned: kit space is a real cost.** Three cassettes take about 24–34% of a 120 L chest cabinet. That compares badly with our own critique of Sure Chill's small compartment (about 7% of its outside volume). The commissioning test should count it.
- **Falsified: "today's 2 × 18650 per cassette is enough".** With the 150 mW controller, the one-cassette chest and two-cassette domestic cases need 22.9 and 40.3 Wh, against 20 and 40 Wh installed. Corrected in `low-power-outage-mode.md`.
- **Downgraded: B as a stand-alone product.** It is safe only where draft is ≥4 W/K and the outlet plume is managed, and it adds a stuck-open freeze mode.
- **Downgraded: the freeze lockout as the main freeze defence for B.** In wax mode there is no lockout, so freeze safety must come from geometry (mixing and outlet placement) and the spring-return flap.

## 7. Next actions

1. **Single most informative: bench test one chimney cassette in a chest fridge.**
   - Room at 25 °C and 43 °C; flap open; no fan.
   - Measure the draft in W/K, and log a thermocouple grid across the vial layer.
   - Gates: draft ≥3–4 W/K, and no vial position below +2 °C.
   - This settles B6 and B7, the two top risks.
2. **Humid soak test.** Run the flap and the fan through 50 charge and discharge cycles in a 90% RH, 2–8 °C cabinet. Record freezing, sticking and current.
3. **Firmware:** stuck-open alarm, monthly fan or flap self-test, and P1/P2/P4 plausibility checks.
4. **Relay wiring:** in series with the host thermostat, kept at a safe setting (A9 and B11).
5. **Hybrid modelling:** separate natural-draft and fan airflow paths in `addon_sim.py`, so the hybrid's fallback can be simulated directly rather than inferred from B's rows.
