# Slide Guide: 13-Slide Symposium Talk (~12 minutes)

All images are 1920 × 1080 in `figures/`. Keep each figure's footer, which says these are model results and estimates.

| # | Slide | Image | Say |
|---|---|---|---|
| 1 | **Title:** a plug-in thermal battery for ordinary fridges | `3d-hero.png` | "We turn the fridge a clinic already has into a vaccine-safe fridge, for about $120–180." |
| 2 | **The problem** | (photo you have rights to, or a title card) | Close to 1 billion people rely on facilities with unreliable power (WHO, 2023). An ordinary fridge leaves +2 to +8 °C about 3 h after a cut. |
| 3 | **The pivot** | `fig01_pivot_value_of_cold.png` | Stored cold was 28:1 uneconomic at geothermal plants. In a fridge it is the product, worth 20–50× more. |
| 4 | **The kit** | `3d-cassette.png` + `3d-controller.png` | Two parts. A controller that runs the fridge's own compressor on a vial probe. Cassettes holding 6 kg of water, switched by two fans. |
| 5 | **How it works** | `3d-charge.png` → `3d-outage.png` | Grid on: the charge fan lets the fridge freeze the ice. Power cut: the discharge fan meters cold in, on battery. |
| 6 | **Hour by hour** | `fig08_operating_cycle.png` | Walk through states 1–4. The ice sits at 0 °C while melting and never goes below −2 °C. |
| 7 | **Architecture and firmware** | `fig10_architecture.png` (backup: `fig11_firmware_states.png`) | Cooling always comes first. Every failure is fail-warm. |
| 8 | **Engineering story: we iterated** | `fig04_design_iteration.png` | Bolting the ice to the cold plate subcooled it to −10 °C and leaked cold (84 min below +2 °C). Fans fixed both problems. |
| 9 | **The freeze rule** | `fig05_freeze_lockout.png` | Slower air is colder air. So the fan pulses at full speed, and an outlet probe locks it out below +2 °C. |
| 10 | **Evidence (model)** | `fig03_time_in_range.png` → `fig02_outage_72h.png` | 100% in range under daily shedding, against 45–56% for the fridge alone. Three cassettes hold a chest fridge for 72 h. 0 min below +2 °C. |
| 11 | **Sizing and cost** | `fig06_kit_sizing.png` → `fig07_cost_benchmark.png` | Two cassettes give a domestic fridge 37 h. The kit costs about $120–180, against $481+ for a battery or $768+ for a new prequalified fridge. |
| 12 | **Proof and impact** | `fig13_validation_plan.png` (backups: `fig14_bench_prototype.png`, `fig15_impact_framework.png`) | Bench, then climate chamber, then a paired field pilot. Primary endpoint: excursion-minutes. Kill criteria are stated up front. |
| 13 | **Future + ask** | `fig16_microgrid_roadmap.png`, then `fig09_design_point.png` | The controller is network-ready, so fleets become a solar-charged thermal battery. Ask: fridges to test, a climate chamber, pilot clinics. |

## Backups

- `fig12_comparison_matrix.png`
- `fig11_firmware_states.png`
- `3d-chest.png`

## Likely questions

**"Isn't this just ice packs in a fridge?"**
No. The ice is insulated and fan-switched. The controller decides when it charges, stops charging at −2 °C,
and meters cold out with a freeze lockout. Fig. 4 shows what happens without that switching.

**"Why not a battery?"**
- Cost: about $120–180 against $481–1,282.
- Power: less than 1 W during an outage, against inverter standby.
- Lifetime: no battery ageing in heat.
- Daily control: it also fixes the fridge's temperature control every day.

**"Which fridges?"**
Direct-cool compressor fridges with an ice box or cold plate, plus chest fridges. Frost-free fridges get the
controller only in v1.

**"Is it proven?"**
No. It is a model. The $60 bench prototype is the next step, with pass rules set in advance.
