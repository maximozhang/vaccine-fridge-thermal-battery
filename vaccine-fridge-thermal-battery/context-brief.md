# Context Brief: Plug-in Thermal Battery for Vaccine-Safe Fridges

*Design v0.2 2026-11-24; research update 2026-12-21 (§11) · Summary for team members, mentors and judges*

**Status.**
- This is a concept design backed by simulation. Nothing has been built or measured.
- Fridge parameters are assumptions, and the weather and outages in the simulation are synthetic.
- Kit prices are estimates; the benchmark prices are UNICEF data.

---

## 1. The problem

- **Scale.** Close to **1 billion people** in low- and lower-middle-income countries rely on health facilities with unreliable or no electricity (WHO, World Bank, IRENA, SEforALL, *Energizing Health*, 2023).
- **The temperature window.** Vaccines must stay between **+2 and +8 °C**. Many are also ruined by freezing.
- **What clinics actually use.** Many small clinics and pharmacies use ordinary domestic fridges [verify]. In our model these leave the safe range about **3 hours after a power cut**, and their thermostats can also freeze or drift.
- **Today's options are expensive or labour-heavy:**

  | Option | Price | Drawback |
  |---|---|---|
  | Battery + inverter | $481–1,282 | Expensive per hour of backup |
  | Generator | Fuel at $3–22/day | Needs fuel and someone present |
  | New prequalified fridge | $768–4,829 (UNICEF, before installation) | Replaces the fridge |
  | Cold boxes | $96–239 | Manual, holds only 15–25 L |

## 2. How we got here

1. **Geothermal storage.** We started with cold storage for geothermal power plants. It needed **28–57 kWh of stored cold to win back 1 kWh of electricity**, which is uneconomic.
2. **The lesson.** Stored cold is worth little as an input to a power plant, but a lot when cold is the product. In a fridge it is worth **20–50× more** per unit.
3. **A lid module.** Our first fridge design was a lid with its own compressor, at $660–1,450. That was too expensive, and close to the price of a new ice-lined fridge.
4. **This design.** Don't add a compressor. **Use the fridge's own compressor**, and add a brain plus a small, switchable thermal battery.

## 3. The design

A two-part kit that plugs into the fridge a clinic already has.

**Smart controller (the brain)**
- A small box between the wall socket and the fridge. A relay switches the fridge's compressor.
- Four probes:
  - a **vial probe** in glycol that reads like a real vaccine, used for control;
  - cabinet air;
  - ice core;
  - cassette outlet.
- Battery backup (2 cells per cassette), display with "hours of cold left", alarm, 60-day log, phone app.
- Protects old compressors: restart delay, low and high voltage cut-off.

**Cold cassette (the thermal battery), 1–3 per fridge**
- An insulated box, about 20 × 17 × 30 cm, holding **6 kg of water on fins**. That is 0.47 kWh of cold.
- **Charge fan + sealed collar.** With power on, air loops between the fridge's cold plate and the ice, so the fridge freezes the water.
- **Discharge fan + bypass slot + diffuser.** During a power cut, it meters cold into the cabinet on battery power.
- **Both fans off.** The ice is insulated from everything, so the controller decides exactly when cold flows.

## 4. How it works

| Mode | What happens |
|---|---|
| Normal | The controller keeps the vial probe at **5 °C**. Air is never allowed below +2.5 °C. |
| Charging | Uses spare compressor capacity. Stops once the ice reaches **−2 °C**. Cooling the vaccines always comes first. |
| Pre-charge | Tops up the ice before predicted power cuts, using learned or entered load-shedding times. |
| Power cut | The discharge fan pulses **at full speed** when the vial passes +6 °C, and stops below +4.5 °C. |
| Power returns | Waits 3 minutes, checks the voltage, cools, then recharges. |

**Freeze safety has three layers:**
1. Charging stops at −2 °C, so the ice never gets very cold.
2. The bypass mixes in cabinet air.
3. The outlet probe blocks the fan below +2 °C.

**Most failures fail warm.** If a fan, the battery or the controller fails, the fridge warms slowly and sounds an alarm, but outage cooling is lost within 2–4 h (`failure-modes-and-technoanalysis.md`). One kit-introduced failure fails *cold*: a compressor relay welded shut runs the compressor non-stop. The fix is to wire the relay in series with the fridge's own thermostat, kept at a safe setting, so a dead or welded controller hands control back to it.

## 5. The key engineering finding

The first cassette bolted the ice directly to the fridge's cold plate. In simulation:
- the ice dropped to **−10 °C**;
- cold leaked into the cabinet uncontrolled, giving **84 minutes below +2 °C** in one case;
- a domestic fridge spent only **77% of the time** in range.

Switching both heat paths with fans fixed this. Across every simulated run, **0 minutes were spent below +2 °C**.

A second finding: slower air comes out colder. That is why the fan only ever runs at full speed.

## 6. Results (simulation, daily ambient 26–43 °C)

| Fridge | Fridge alone, daily 12 h cuts | With kit | Hours of backup from a full kit |
|---|---|---|---|
| Domestic upright, 2 cassettes | 45% in range | **100%** | 37 h (56 h with 3 cassettes) |
| Chest vaccine fridge, 1 cassette | 56% | **100%** | 36 h |
| Chest vaccine fridge, 3 cassettes | 56% | **100%**, including a 72 h outage | more than 72 h |

- **Domestic fridges in hot climates need at least 2 cassettes.** With one, a single fan can't move enough cold, giving only 7 h of backup.
- **Electricity use** is about **22% higher** than the fridge alone, mostly cold stored for the night.

## 7. Cost (estimates)

| Kit | Installed price |
|---|---|
| Controller only | $40–100 |
| Controller + 1 cassette | $61–183 (**about $120**) |
| Controller + 2 cassettes | $88–269 (**about $180**) |
| Controller + 3 cassettes | $116–356 |

Parts per kit: the controller costs $27–55 and each cassette $17–41. One-time engineering costs are excluded: firmware, certification and testing.

## 8. Limits (be upfront about these)

- **Unproven.** It is a model with assumed fridges.
- **Fit.** It works on **direct-cool compressor fridges** with an ice box or cold plate, and on chest fridges. Frost-free fridges get the controller only in v1.
- **Space.** Each cassette takes about **11 L** of cabinet space; 3 cassettes take about **24%** of a 120 L chest fridge (about 34% for the taller chimney cassette, §11).
- **Battery margin.** With the assumed 150 mW controller, today's 2 cells per cassette are slightly short for a worst-case outage on the 1-cassette chest and 2-cassette domestic cases, and heat aging shortens holdover further (§11).
- **Long outages.** A 72 h outage on a leaky domestic fridge needs 3 or more cassettes.
- **Prior art.** Controllers, monitors and built-in ice storage exist. Novelty is not established, and patents need checking (Sure Chill uses a related water-density principle).

## 9. Proof plan

| Stage | What | Pass rule |
|---|---|---|
| 1 | **Bench prototype**: about $165–290 in parts at hobby retail (estimate; the earlier $60 figure had no parts list), 2–3 weeks, old domestic fridge | Ice refreezes within 14 h; outlet never below +2 °C; a 24 h power cut held at +2 to +8 °C |
| 2 | **Climate tests**: 25 / 32 / 43 °C, 3 fridge models | 100% in range, no vial below +2 °C |
| 3 | **Field pilot**: 5–10 clinics, each paired with an unmodified control fridge | **90% fewer** minutes out of range, zero freeze alarms |

**Kill criteria.** Stop if:
- a real fridge can't refreeze a cassette within a day of normal grid hours; or
- any vial drops below +2 °C with all safety layers working.

## 10. Future: renewable thermal microgrid

The controller is designed to join a network later, so many kits can act as one solar-charged thermal
battery. This is a concept for a future project, not part of the current design.

- **Each kit reports** its ice level, hours of cold left and how much load it can shift.
- **Each kit accepts** "charge now" or "wait" signals from a mini-grid.
- **Safety rule.** Local safety always wins; no signal can push a vial outside +2 to +8 °C.
- **Roadmap:**
  1. stand-alone kit;
  2. connected fleet with a dashboard;
  3. refreezing on midday solar surplus;
  4. community microgrid with a shared solar ice hub and swappable cassettes.
- **Illustrative scale.** 1,000 kits could shift about **0.8 MWh per day** of cooling energy to solar hours.

## 11. Research update (December 2026)

**Sure Chill comparison.**
- Sure Chill (patent US 9,618,253 B2, active, estimated expiry 2031) keeps vaccines in a box submerged in water. It uses water's maximum density at about 4 °C, so no fan or battery is needed.
- The Godrej GVR 51 Lite (WHO PQS E003/080) has a holdover of about 90 h. Its vaccine compartment is 50.5 L, about 7% of its outside volume.
- Our kit differs in two ways: it retrofits an existing fridge, and it gates air with a controller rather than relying on water density.

**Battery-free outage mode** (`low-power-outage-mode.md`).
- The binding limit is peak cooling power, not stored cold.
- Two changes cut the outage energy budget from 23–40 Wh to about 0.4–6 Wh:
  - a low-resistance cassette;
  - a 5 mW controller.
- A truly battery-free version is possible only in the well-insulated chest fridge with 3 cassettes. It uses a chimney cassette whose cold air falls out by itself, a latching flap, a wax backup and lithium-ion capacitors.

**Failure analysis** (`failure-modes-and-technoanalysis.md`, model `models/failure_modes.py`).

| | Battery fan cassette (today) | Chimney cassette + flap + capacitors |
|---|---|---|
| Single failures that end outage cooling | Fan, battery, controller, charger, vial probe (each → 2–4 h holdover) | Only a flap frozen shut; the wax backup covers the rest |
| Airflow halved | Loses ≤4 h | Fails within 4–5 h, except chest ×3 |
| Freeze hazard | Mixed outlet; no stuck-open mode | Flap stuck open in a cool room froze vials (model); cold plume onto vials not modelled |
| Outage energy | 23–40 Wh (NMC cells, aging in heat) | 0.2–0.4 Wh (no battery) |
| Space, 120 L chest, 3 cassettes | ~24% | ~34% |
| Installed price, 3 cassettes | ~$235 | ~$290–470 (estimate) |

**Current direction: a hybrid.**
- The cassette is the low-resistance chimney cassette, with a latching flap and the wax backup.
- A slow boost fan (30–75 mW) runs from LFP cells or capacitors kept inside the cabinet, with a 5 mW controller.
- With the fan working, it has the fan system's margin. If the fan or store fails, it falls back to natural draft.
- **Next test:** bench a chimney cassette in a chest fridge with no fan at 25 °C and 43 °C room temperature. Measure the draft (gate: at least 3–4 W/K per cassette) and map temperatures across the vial layer (gate: no vial below +2 °C).

**3D models:** `symposium/3d/system-comparison-3d.html` (both systems, failure points marked) and `symposium/3d/chimney-cassette-3d.html`. Serve the folder locally, e.g. `python3 -m http.server 8765` from `symposium/3d/`.

## Where to find everything

| Item | File |
|---|---|
| Design spec | `addon-design.md` |
| Cost analysis | `cost-reevaluation.md` |
| Simulation | `models/addon_sim.py` |
| Battery-free outage research | `low-power-outage-mode.md` |
| Failure modes and system comparison | `failure-modes-and-technoanalysis.md`, `models/failure_modes.py` |
| Sources and open verification items | `sources-and-verification.md` |
| Symposium package (paper, slides, 22 figures, 3D model, video) | `symposium/` |
