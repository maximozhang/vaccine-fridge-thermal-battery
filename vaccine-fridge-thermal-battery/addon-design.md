# Add-on Design: Smart Controller + Fan-Switched Cold Cassette

*Version 0.2, 2026-11-24. This version supersedes v0.1, which used plate-contact charging.*

**Goal.** A plug-in add-on that turns an ordinary or old compressor fridge into a vaccine-safe fridge:
- it holds +2 to +8 °C every day and rides through power cuts;
- it logs temperatures and raises alarms;
- it uses the fridge's own compressor;
- it costs about $120–180.

It is not an ice-lined fridge and not loose water packs. It is also built to join a renewable thermal
microgrid later (§8).

**Evidence status.** Fridge parameters are assumptions. Weather and outages are synthetic.
- Simulation: `models/addon_sim.py`, output in `addon_sim_output.txt`.
- Sizing basis: `models/addon_sizing.py`.
- Cost benchmarks: `cost-reevaluation.md`.
- Component prices are estimates, not quotes. Nothing has been built.

---

## 1. Parts

### Smart controller

- **Connection:** a plug-in box that sits between the wall socket and the fridge.
- **Hardware:** an ESP32-class microcontroller, a 16 A relay that switches the fridge's compressor, and mains-voltage sensing.
- **Probes:** four thin leads run through the door seal:

  | Probe | Position | Purpose |
  |---|---|---|
  | P1 | Vial bottle (glycol buffer) | Control: reads like a real vaccine, not fast-moving air |
  | P2 | Cabinet air | Air low-limit |
  | P3 | Ice core | How frozen the cassette is |
  | P4 | Cassette outlet | Freeze lockout |

- **Battery:** two 18650 cells per cassette. They run the controller and fans through outages.
- **Interface:** a display ("5.0 °C · 31 h cold left"), a buzzer, a 60-day log, and a Bluetooth/Wi-Fi phone app.

### Cold cassette (1–3 per fridge)

- **Body:** an insulated box about 20 × 17 × 30 cm (about 11 L outside), holding **6 kg of water in a finned container**. That is 0.47 kWh_th of cold.
- **Charge fan (top) and sealed collar:**
  - The collar seals against the fridge's cold plate (the ice box or evaporator).
  - With the fan on, air loops between the cold plate and the ice fins, and the fridge's own compressor freezes the water.
  - The fan runs on mains power only.
- **Discharge fan (front), bypass slot and diffuser:**
  - With this fan on, cabinet air passes over the ice.
  - The bypass mixes in uncooled air, and the diffuser spreads it.
  - The fan runs on battery during outages.
- **With both fans off, the ice is sealed from everything.** The only path is about 0.25 W/K of leakage through the insulation.

### Why fans switch both heat paths (design iteration)

v0.1 bolted the ice to the cold plate with an aluminium plate. In simulation that was worse in two ways:

- **The ice subcooled to −9 to −10.5 °C** whenever the compressor ran, because the controller had no way to stop the plate cooling it.
- **The cold leaked into the cabinet uncontrolled.**
  - Chest fridge with 3 cassettes, 72 h outage: air below +2 °C for **84 min**.
  - Domestic fridge with daily power cuts: only **77%** of time in range.

With fans switching both paths, the controller stops charging at −2 °C and decides exactly when cold
reaches the vaccines. Result: **0 min below +2 °C in every simulated run** (Fig. 4).

Earlier I said the plate version would overcool in cool rooms. The simulation did not show that, so the
reason for the change is subcooling and uncontrolled cold in hot climates instead.

---

## 2. Operation

| State | What happens |
|---|---|
| **1 Cool** (grid on) | The compressor holds the vial probe at 5 °C (band 3.5–6.5). The air is never allowed below +2.5 °C. |
| **2 Charge** (grid on, spare capacity) | The charge fan runs while the compressor runs, up to 70% of its cooling capacity. It stops at −2 °C ice, and pauses whenever the vial passes +6 °C, because cooling comes first. |
| **3 Pre-charge** | Tops up every cassette 4–6 h before a predicted cut, using learned or entered load-shedding times. |
| **4 Outage** (battery) | The discharge fan pulses **at full speed** above +6 °C on the vial probe, and stops below +4.5 °C. |
| **5 Recover** | Waits 3 min, checks the voltage, cools first, then recharges. |

**Always-on safety rules:**
- Outlet below +2 °C: fan blocked.
- Air below +2.5 °C: compressor off.
- Voltage outside 180–260 V: compressor off.
- Minimum on-time 2 min and off-time 5 min.
- Any fault fails warm, with an alarm.
- The relay is normally closed, so the fridge falls back to its own thermostat.

**Why full speed and never slow:** slower air leaves the ice colder. With 0 °C ice, the outlet is
+3.2 °C at full speed but +0.5 °C at 25%. Freeze safety therefore has three layers (Fig. 5):
1. charging stops at −2 °C;
2. the bypass mixes in cabinet air;
3. the outlet probe locks the fan out.

---

## 3. Simulated performance (synthetic, 7 days, daily ambient 26–43 °C)

**Time in +2 to +8 °C (vial probe)**

| Configuration | Daily 12 h shedding | One 72 h outage | Random weak grid |
|---|---|---|---|
| Domestic fridge (H1) alone | 45% | 52% | 57% |
| H1 + controller + 2 cassettes | **100%** | 74% | **100%** |
| Chest fridge (H2) alone | 56% | 55% | 73% |
| H2 + 1 cassette | **100%** | 76% | **100%** |
| H2 + 3 cassettes | **100%** | **100%** | **100%** |

**Hours of cold from a full kit (long outage)**

| | 1 cassette | 2 cassettes | 3 cassettes |
|---|---|---|---|
| H1 domestic | 7 h | 37 h | 56 h |
| H2 chest | 36 h | > 72 h | > 72 h |

- **One cassette on a leaky domestic fridge is power-limited.** One 0.6 W fan can't move enough cold for
  39 W of load at 43 °C, so **domestic fridges in hot climates need at least 2 cassettes.**
- **Freeze margin:**
  - air never below +2.4 °C;
  - vial never below +2.5 °C;
  - outlet never below +2.1 °C;
  - 0 min below +2 °C across all runs.
- **Electricity:** H1 with daily shedding uses 4.44 kWh_e per week, against 3.63 for the fridge alone
  (+22%), plus 0.1 kWh of fan energy. Most of the increase is the cold stored for the night.
- **Pre-charge:** modest benefit in these scenarios. Store charge at the start of an outage was 100% with
  pre-charge vs 97% without. It matters more when grid windows are short.

---

## 4. Bill of materials

### Smart controller

| Part | Low | High |
|---|---|---|
| ESP32-class microcontroller | $2.50 | $4 |
| 16 A relay + driver | $2 | $4 |
| 5 V mains power supply | $2 | $4 |
| Voltage sensing | $0.50 | $1 |
| 4 probes + glycol vial | $4 | $8 |
| Display | $1.50 | $3 |
| Buzzer + LEDs | $0.50 | $1 |
| First 2 battery cells + charger | $6 | $12 |
| Circuit board + assembly | $3 | $8 |
| Enclosure with plug and socket | $5 | $10 |
| **Controller total** | **$27** | **$55** |

### Cold cassette (each)

| Part | Low | High |
|---|---|---|
| 6 L finned water container | $6 | $15 |
| Insulated shell | $4 | $10 |
| Charge fan + sealed collar + shroud | $3 | $7 |
| Discharge fan + bypass + diffuser | $2.50 | $6 |
| Mounting | $1 | $3 |
| **Cassette total** | **$17** | **$41** |

Each extra cassette also adds 2 battery cells ($4–8).

### Installed price

Includes assembly and test ($3–8), logistics, duty and margin (×1.3–1.6), and installation ($0–15).

| Kit | Installed | Mid |
|---|---|---|
| Controller only | $40–100 | ≈ $70 |
| + 1 cassette | $61–183 | **≈ $120** |
| + 2 cassettes | $88–269 | **≈ $180** |
| + 3 cassettes | $116–356 | ≈ $235 |

**Not included:** firmware and app development, electrical-safety certification, and validation testing.

**Benchmarks:**
- LFP battery + inverter: $481–1,282.
- Long-range cold box: $96–128, or $205–239 for freeze-preventive models (UNICEF 2026).
- New prequalified mains fridge: $768–2,657 (UNICEF 2025–26).
- Solar direct-drive fridge: $2,725–4,829 (UNICEF 2026).

---

## 5. Firmware and app

1. **Vaccine-grade control on the vial probe.** This fixes old fridges with thermostats that freeze or drift [VERIFY prevalence].
2. **Compressor protection.** Restart delay, voltage cut-off, and minimum on/off times.
3. **Cold-store management.** Ice-level estimate from P3 and an energy balance, shown as "hours of cold left".
4. **Outage prediction and pre-charge.** Uses 14-day pattern learning or an entered timetable.
5. **Safe discharge.** Full-speed pulses and the outlet lockout.
6. **Alarms.** Too warm, freezing, power cut, cold running low, battery low, door left open. Optional SMS.
7. **Logging.** 1-min data for at least 60 days, a daily min/max view, and CSV export.
8. **Commissioning test.** Measures heat leak and compressor capacity, recommends the number of cassettes, and rejects fridges that can't be made safe.

## 6. Compatibility

| Fridge type | Status |
|---|---|
| Direct-cool fridges with an ice box or cold plate (common budget domestic fridges) | Yes |
| Chest fridges | Yes. The collar seals to the cold wall. |
| Two-door direct-cool fridge-freezers | Likely; to verify |
| Frost-free fridges | Controller only in v1 |
| Absorption fridges | No |
| WHO-prequalified fridges | Not needed |

## 7. Novelty

- **Already exists:** temperature controllers, monitoring, and ice storage built into ice-lined and solar direct-drive fridges.
- **Our combination:**
  - a retrofit cassette charged by the host evaporator through a fan-switched loop;
  - fan-gated discharge with an outlet freeze lockout that fails warm;
  - control on a vial probe, with pre-charge and a commissioning test.
- Novelty is not established. Check this against products and patents first, including Sure Chill.

## 8. Future: renewable thermal microgrid

The controller is designed to be network-ready, so a later project can operate many kits as one
distributed thermal battery (Fig. 16).

**Roadmap**
1. Stand-alone kit.
2. Connected fleet with a dashboard: GSM, LoRaWAN or Wi-Fi.
3. Solar-aligned charging on mini-grids: kits refreeze at midday surplus and coast at night.
4. Community thermal microgrid: solar power plus a shared ice hub charging swappable cassettes, with the fleet dispatched as one battery.

**Interface (planned)**
- **Reports:** vial temperature, ice level (kWh_th), hours of cold left, flexible load now (W), and the earliest and latest charge time.
- **Accepts:** "charge now", "defer N min", and price or carbon signals.
- **Rule:** local safety always wins. A request can never push a vial outside +2 to +8 °C.
- **Transport:** MQTT; the radio is to be chosen.

**Scale (illustrative, assumptions):**
- one cassette ≈ 0.42 kWh_e of shiftable compressor energy;
- 1,000 kits × 2 cassettes ≈ 0.8 MWh_e/day that can move to solar hours, and about 50–90 kW of switchable load.

## 9. First prototype (about $60, 2–3 weeks)

- **Build:** an ESP32, a relay module, 4 probes and 4 independent thermocouples; a cooler-box cassette with two fans; an old domestic fridge.
- **Pass:**
  - the ice refreezes within 14 h;
  - the outlet never drops below +2 °C;
  - a 24 h cut is held at +2 to +8 °C;
  - no vial reads below +2 °C.
