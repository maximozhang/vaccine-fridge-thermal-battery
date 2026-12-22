# Plug-in thermal battery for vaccine fridges

This is the main project folder. A smart controller plus 1–3 cold cassettes turn an existing clinic
fridge into a vaccine-safe fridge that rides through power cuts. Earlier geothermal research that led
here is in `../archive/geothermal-research/`.

## Contents

| File | What it is |
|---|---|
| `narrative.md` | Submission narrative (short and long versions): the geothermal 28:1 result, the pivot, the proposal |
| `engineering-spec.md` | Concept specification for a retrofittable Thermal Battery Module (TBM): requirements, architecture, sizing, controls, BOM and cost, risks, verification plan |
| `model-walkthrough.md` | Step-by-step explanation of the model: equations, inputs, results |
| `models/tbm_model.py` | Runnable model (standard library only) |
| `models/tbm_model_output.txt` | Output of the latest run |
| `context-brief.md` | **Start here:** one-page context brief on the current add-on design |
| `addon-design.md` | **Current direction:** ~$150 plug-in add-on (smart controller + fan-gated cold cassette charged by the fridge's own compressor) |
| `models/addon_sizing.py` | Sizing behind it (output in `addon_sizing_output.txt`) |
| `cost-reevaluation.md` | First-principles BOM, simplified architectures (passive cassette, in-cabinet lining), UNICEF price benchmarks, <$200 feasibility |
| `models/cost_model.py` | Cost model behind it (output in `cost_model_output.txt`) |
| `low-power-outage-mode.md` | Battery-free outage mode: air movers, energy stores, ranked architectures, design path (models: `models/low_power_sweep.py`, `models/low_power_holdover.py`) |
| `failure-modes-and-technoanalysis.md` | Failure modes (FMEA), failure-injection simulation and multi-perspective comparison: battery fan cassette vs chimney cassette (model: `models/failure_modes.py`) |
| `sources-and-verification.md` | What is sourced, what is unverified, the search list, and expert questions |
| `symposium/` | Symposium paper, slide guide, slide-ready figures (3D renders and model charts), interactive 3D models |
| `symposium/3d/system-comparison-3d.html` | 3D comparison of the battery fan cassette and the chimney cassette, with failure points marked |
| `symposium/3d/chimney-cassette-3d.html` | 3D model of the chimney cassette in a chest fridge |

## Evidence labels

All model inputs are assumptions. All weather, outage and PV profiles are
synthetic. Results are model results, not measured appliance performance. Claims
tagged [VERIFY] need a primary source before external use.

## Run

```
python vaccine-fridge-thermal-battery/models/addon_sim.py
python vaccine-fridge-thermal-battery/models/low_power_holdover.py
python vaccine-fridge-thermal-battery/models/failure_modes.py
```

The 3D pages load three.js from a CDN; serve the folder with `python3 -m http.server 8765` from
`symposium/3d/` and open `http://127.0.0.1:8765/system-comparison-3d.html`.

## Status (2026-12-21)

- **Learned:** the binding limit in an outage is peak cooling power, not stored cold. A low-resistance
  cassette plus a 5 mW controller cuts the outage energy budget from 23–40 Wh to about 0.4–6 Wh. The
  chimney cassette's real strength is its passive wax fallback and latching flap, which keep cooling going
  when the electronics or store fail.
- **Falsified or downgraded:** "2 × 18650 per cassette is enough" (short in two cases with the 150 mW
  controller); "every failure fails warm" (a welded relay fails cold unless wired in series with the
  host thermostat); the chimney cassette as a stand-alone product (fails at half airflow outside the
  chest ×3 case, and adds a stuck-open freeze mode).
- **Largest uncertainty:** whether natural draft reaches 3–4 W/K per cassette without a cold plume
  freezing the bottom layer of vials.
- **Next action:** bench test one chimney cassette in a chest fridge at 25 and 43 °C, no fan, with a
  thermocouple grid across the vial layer. Current direction is the hybrid in
  `failure-modes-and-technoanalysis.md`.
