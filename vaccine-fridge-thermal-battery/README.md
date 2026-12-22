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
| `sources-and-verification.md` | What is sourced, what is unverified, the search list, and expert questions |
| `symposium/` | Symposium paper, slide guide, 19 slide-ready figures (3D renders and model charts), interactive 3D model |

## Evidence labels

All model inputs are assumptions. All weather, outage and PV profiles are
synthetic. Results are model results, not measured appliance performance. Claims
tagged [VERIFY] need a primary source before external use.

## Run

```
python "vaccine-fridge-thermal-battery/models/tbm_model.py"
```

## Status (2026-11-23)

- **Learned:** stored cold is worth far more here than in geothermal, because it
  is the end use (1 kWh_th displaces about 1/COP kWh_e plus inverter standby) and
  not a 28:1 input to a heat engine. An ice module with a passive gravity damper
  holds a chest fridge at +2 to +8 °C through 72 h outages in simulation.
- **Downgraded:** charging an in-band PCM through the cabinet air (only about 3 K
  of driving force). The +5 °C PCM on a domestic host (fan loop undersized). The
  efficiency framing (the module adds about 80% to electricity use).
- **Largest uncertainty:** real cabinet UA of clinic fridges, and whether the air
  returned from an ice store stays above +1 °C near the product.
- **Next action:** a power-off warm-up test on two real fridges, then a 10 kg ice
  module bench test with logged returned-air temperature.
