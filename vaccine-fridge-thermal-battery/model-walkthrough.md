# Step-by-Step Model: How the Thermal Battery Module Works

Companion to `models/tbm_model.py` (output: `models/tbm_model_output.txt`).
Every input is an **assumption**. Weather, outages and solar are **synthetic**.
Results are **model results**, not measured performance.

Units: W_th / kWh_th = heat; W_e / kWh_e = electricity. They are never mixed
without a COP.

---

## Step 0: Operating sequence in plain terms

1. **Grid or sun available.** The host fridge runs normally on its own
   thermostat. Separately, the module's DC compressor freezes the water packs
   (evaporator about −10 °C) until the store reaches −1 °C, then stops.
2. **Power fails.** The host compressor stops and the cabinet starts warming,
   about 1–3 K per hour.
3. **Cabinet reaches +6.5 °C.** The wax-actuator damper opens. Warm cabinet air
   rises into the module through the upper port, gives up heat to the ice, and
   sinks back through the lower port and a diffuser. No electricity is used.
4. **Cabinet falls to +4.5 °C.** The damper closes. Steps 3–4 repeat, holding
   the cabinet in a 4.5–6.5 °C sawtooth while the ice melts.
5. **Power returns.** The host takes over the cabinet. The module recharges in
   the background.
6. **Safety.** If the returned air drops below +1 °C, a freeze interlock closes
   the damper. Alarms trigger on +2/+8 °C excursions or low state of charge.

---

## Step 1: Heat-load budget

**Equation.** Q_cab = UA_cab · (T_amb − T_cab) + Q_door

- UA_cab: whole-cabinet heat-loss coefficient (W/K). Assumed 0.5 for a chest
  vaccine fridge (H2) and 1.0 for a domestic upright (H1). **This is the most
  important unmeasured number** (falsification test F1).
- Q_door = openings/day × energy per opening / 86,400 s. 8 openings × 3 kJ
  (chest) or 8 kJ (upright) gives under 1 W on average.

**Result.** At 43 °C ambient: H2 19.3 W_th (0.46 kWh_th/day), H1 38.7 W_th
(0.93 kWh_th/day).

**Host electricity** = Q / COP, with COP = 0.30–0.33 × Carnot (evaporator
−10/−15 °C, condenser at ambient + 12 K). This gives 0.35–0.84 kWh_e/day at
43 °C, which is plausible for small fridges. Check against nameplate and
measured data.

## Step 2: Size the store

**Equation.** E_store = [Q_cab + UA_shell · (T_amb − T_melt)] × hours
   and mass = E_store / (L × utilisation)

- The design case is a *constant* 43 °C. The simulated climate swings 26–43 °C,
  which is why a store sized for 72 h actually lasted 96 h in Step 7.
- Ice: L = 334 kJ/kg (sourced property) × 0.85 utilisation (assumed).
- **The module shell loss matters.** UA_shell = 0.30 W/K adds about 13 W at
  43 °C against a cabinet load of 19 W (H2).

**Result.** H2, 72 h: 2.32 kWh_th, which is 29 kg of ice or 49 standard 0.6 L
water packs.

## Step 3: Check that the heat can actually move

**3a. Gravity loop (ice).** Stack-driven flow through two ports in series:
   v = Cd · √(2 g h ΔT / T), ṁ = ρ · (A/√2) · v, Q = ε · ṁ · c_p · ΔT.
At ΔT = 6.5 K and h = 0.4 m, H2 needs about 0.03 m² per port. That is
practical. The loop self-regulates, because Q ∝ ΔT^1.5.

**3b. +5 °C PCM.** ΔT is only about 1.5 K, so the ports would need to be
0.26–0.53 m². A fan (2.5 W_e, about 10 L/s) is therefore required. It is enough
for H2 but not for H1.

**3c. Why not charge through the cabinet?** A PCM melting inside the 2–8 °C
band has at most about 3 K of driving force each way, right at the band limits.
This was rejected, so the module has its own evaporator.

## Step 4: Charging energy and time

**Equation.** COP_module = 0.35 × T_evap / (T_cond − T_evap); P_e = Q_charge / COP.

**Result (ice, H2).** COP 1.4–2.0. 51–71 W_e for 100 W_th of charging. A 24 h
store recharges in 4–8 h and a 72 h store in 13–23 h. Solar-only daily
recharge needs 73–125 W_p of PV, and 250 W_p is specified to cover cloudy days.

## Step 5: Time-stepped simulation

**State variables.** Cabinet temperature T_cab (lumped thermal mass C), and store
enthalpy E (enthalpy method: sensible below the melt point, latent plateau,
sensible above). The time step is 60 s over 7 days.

**Energy balances.**
- Cabinet: C · dT_cab/dt = UA_cab(T_amb − T_cab) + Q_door − Q_host − Q_link + P_fan
- Store:   dE/dt = UA_shell(T_amb − T_store) + Q_link − Q_charge
- Q_link = UA_closed(T_cab − T_store) + [damper open] · Q_gravity-or-fan

**Synthetic scenarios.**
- S1: grid off 18:00–06:00 every day.
- S2: a 72 h outage starting on day 2.
- S3: random on/off blocks, about 40% off.
- S4: no grid; the module charges from 250 W_p PV and one day is cloudy (35%).

**Results.**
- H2 with ice or PCM held +2 to +8 °C 100% of the time in all four scenarios.
- Without the module, H2 was in range 2–73% of the time.
- H1 with ice held 100% in all scenarios. H1 with PCM failed (23–84%) because
  its fan loop is undersized.
- Coldest returned air: +0.7 to +1.7 °C for ice. This passes the 0 °C indicator
  but is marginal against the +1 °C target.
- Total electricity rose by about 80% (H2, S1).

**Conservation check.** The integrated heat flows equal the stored-energy change
to about 1e-8 J in every run.

**Limitation.** The cabinet is a single node, so stratification and
cold spots near the inlet are invisible to this model. That is why F2 needs a
bench test.

## Step 6: Economics

The two systems are costed at the same holdover, with a consistent boundary:
everything needed to keep the existing fridge cold through the outage.

- **TBM:** fixed $590–1,280, plus $32–82 per kWh_th for ice storage.
- **Li-ion + inverter:** usable kWh_e = (Q_cab × hours / COP_host + P_idle ×
  hours) / η_inv; nominal = usable / 0.8 DoD; $350–700 per nominal kWh plus a
  $200–450 inverter.
- **Marginal cost per extra day of holdover:** ice $25–63 against Li-ion
  $238–617, roughly a 10× difference. Fixed costs push the capex break-even out
  to somewhere between 24 and 48 h.
- **Not yet costed:** battery replacement, theft, and avoided vaccine losses.

## Step 7: Sensitivity (H2 ice, holdover from full charge; baseline 96 h)

| Change | Holdover |
|---|---|
| Store mass ×0.5 | 49 h (−49%) |
| Cabinet UA ×2 (domestic-grade host) | 58 h (−39%) |
| Module shell UA ×2 | 69 h (−29%) |
| Cabinet UA ×1.5 | 74 h (−24%) |
| Usable latent 0.70 | 79 h (−18%) |
| Door heat ×3 | 94 h (−2%) |
| Port area ×0.5, exchanger ε 0.4, or damper leak ×3 | 96 h (≈0%) |
| No module (host alone) | 2.1 h (H2), 1.3 h (H1) |

**What decides the design:** host UA and module insulation. Heat-exchanger
detail barely matters for the ice variant.

---

## How to change an assumption

Edit the dictionaries at the top of `models/tbm_model.py` (`HOSTS`, `MEDIA`,
`MODULE`, `COST`, `CLIMATES`), then rerun:

```
python "vaccine-fridge-thermal-battery/models/tbm_model.py" > "vaccine-fridge-thermal-battery/models/tbm_model_output.txt"
```

Uses the standard library only, and runs in about 1 s.
