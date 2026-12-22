# Plug-in thermal battery for vaccine fridges

Global Sustainability Challenge 2026–27 project.

**Goal:** turn the ordinary fridge a rural clinic already owns into a vaccine-safe fridge that holds
+2 to +8 °C through power cuts, for about $120–180 instead of a $768–4,829 new prequalified fridge.

The kit has two parts:

- **Smart controller** that plugs in between the wall socket and the fridge. It runs the compressor
  from a probe that reads like a real vaccine vial, and it logs temperatures and raises alarms.
- **Cold cassettes**, 1–3 per fridge, each about 6 kg of water. The fridge's own compressor freezes
  them while power is on, and they release that cold into the cabinet during an outage.

**Current direction (December 2026):** a hybrid cassette: a low-resistance chimney cassette with a
latching flap and a passive wax backup, plus a slow boost fan on a small store inside the cabinet. See
the failure analysis below.

**Status:** concept design backed by simulation. Nothing has been built or measured. Fridge parameters
are assumptions, and weather and outages in the models are synthetic. See the evidence labels in each file.

## Start here

| File | What it is |
|---|---|
| [`vaccine-fridge-thermal-battery/context-brief.md`](vaccine-fridge-thermal-battery/context-brief.md) | One-page summary of the current design |
| [`vaccine-fridge-thermal-battery/addon-design.md`](vaccine-fridge-thermal-battery/addon-design.md) | Design spec: controller, cassette, operating modes, bill of materials |
| [`vaccine-fridge-thermal-battery/low-power-outage-mode.md`](vaccine-fridge-thermal-battery/low-power-outage-mode.md) | Latest research: removing the battery, air movers, energy stores, design path |
| [`vaccine-fridge-thermal-battery/failure-modes-and-technoanalysis.md`](vaccine-fridge-thermal-battery/failure-modes-and-technoanalysis.md) | Failure points and techno-analysis: battery fan cassette vs chimney cassette, and the recommended hybrid |
| [`vaccine-fridge-thermal-battery/cost-reevaluation.md`](vaccine-fridge-thermal-battery/cost-reevaluation.md) | Cost model and UNICEF price benchmarks |
| [`vaccine-fridge-thermal-battery/sources-and-verification.md`](vaccine-fridge-thermal-battery/sources-and-verification.md) | What is sourced, what still needs verifying |
| [`vaccine-fridge-thermal-battery/symposium/`](vaccine-fridge-thermal-battery/symposium/) | Paper, slide guide, figures, 3D model |
| [`vaccine-fridge-thermal-battery/README.md`](vaccine-fridge-thermal-battery/README.md) | Full file list for the project folder |

## Run the models

Python 3, standard library only. Run from the repository root:

```
python vaccine-fridge-thermal-battery/models/addon_sim.py          # main simulation of the kit
python vaccine-fridge-thermal-battery/models/low_power_holdover.py  # battery-free outage options
python vaccine-fridge-thermal-battery/models/failure_modes.py       # failure injection: fan vs chimney cassette
python vaccine-fridge-thermal-battery/models/cost_model.py          # cost estimates
```

## Background

The project started as research on storing cold to help air-cooled geothermal power plants on hot
days. That turned out to be uneconomic (28–57 kWh of stored cold to recover 1 kWh of electricity),
but it showed that stored cold is worth far more when cold is the product, as in a vaccine fridge.
That earlier work is kept in [`archive/geothermal-research/`](archive/geothermal-research/) for reference.
