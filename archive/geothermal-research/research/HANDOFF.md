# Handoff to the next research session

**Written:** 2026-11-23, at the end of an exploratory session. **Read first:** `CLAUDE.md`
(the charter), then `context/problem-brief.md`, then this file.

## How much to trust what's here

- Everything was produced in **one exploratory session**, by the same model that formed
  the conclusions. Treat it as a lead list, not a foundation.
- Most "sourced" claims were read **only through search-result summaries**. Page and
  section locators are missing (see `access` in `research/claims.csv`).
- Model results E002–E004 come from **simple scripts** with assumed inputs (a linear ACC,
  a fixed-heat-input ideal cycle, no fan or brine-pinch effects). **Re-derive them
  independently** before building on them. Don't just rerun the scripts.
- An external analysis pasted by the user has been checked and partly corrected (D013).

## Update, second session (2026-11-23): Option A tested and rejected

- **Option A was tested and rejected** (H6, E005, D014). This is the price-dispatched
  supplemental night-air cold store. Full write-up: `research/option-a-report.md`.
- **H5 is rejected with it.** The store loses to the same coolers bolted onto the ACC at every
  size and cost tested. Deluge beats it 2–40× per MWh_e.
- **NREL evidence now has locators** from the full texts (C46–C50). NREL had already valued
  hot-hour output with TOD factors.
- **The one Nevada PPA checked is flat**, with no time-of-delivery factor (C53).
- **Measured public data are now in `research/data/`:**
  - KNFL 2024 hourly weather.
  - CAISO SP15 2024 day-ahead LMP.
- **Next:** H4, with operator data (see the report).

## Pass log (exploratory passes, one file each, `research/pass-NNN.md`)

### Pass 001: brine time-shift and solar boost (both rejected)
- **Key correction:** measured NV seasonal derate is 1.5–2.5× our model's (C60, C62).
- **Next pass:** explain that gap, then size H4.

## Current state in one paragraph (first session, partly superseded by the update above)

The original idea (a night-air paraffin PCM battery) is downgraded. Simple models say
each kWh_th of cold storage recovers only ~0.036 kWh_e at full load, and ~0.0175 kWh_e
when it works alongside the existing air-cooled condenser (ACC). The rule behind the
second number is R ≈ (dW/dTc)/G_acc. On those numbers storage must cost under about $4–17
per kWh_th installed, so only earthworks-cheap stores (H5) might survive. Real-time chiller
boosting and borehole sinks are rejected by bounds. The most promising direction is H4,
recovering losses the existing ACC already suffers. It fits the team priorities in
`context/problem-brief.md` §1: water-free, retrofit, and recovering hot-hour output.

## Suggested research phase (in order; stop early wherever a bound decides)

1. **Audit the evidence.**
   - Read the full texts behind every `sourced-unlocated` claim and add page numbers.
   - Find primary sources for every `needs-source` claim (list below). Correct or
     delete claims that fail.
2. **Get real plant evidence.**
   - **EIA-860** gives plant cooling type and **EIA-923** gives monthly net generation
     per plant. Together they test the seasonal derate (C04) for actual air-cooled binary
     plants in NV, CA, UT and OR. Check data availability; don't assume.
   - Look for any published hourly output, or condenser pressure versus dry-bulb, for
     real plants. This yields G_acc and the hot-day deficit (problem brief §9, item 1).
3. **Establish baselines on one common boundary.** Measure each in net kWh_e/yr, capex,
   water and parasitics:
   - deluge cooling (NREL 2013 has water and cost data)
   - evaporative pre-cooling
   - added ACC bays or fans
   - hybrid wet/dry
4. **Upgrade the model.**
   - Add ACC fan power (gross versus net), off-design turbine behavior and brine-side
     pinch.
   - Use isopentane as well as isobutane.
   - Run a **full year of measured hourly weather** at the station nearest a chosen
     real plant (D007).
   - Add night recharge with the hot-night correlation.
5. **Evaluate H1–H5 against the baselines** on net kWh_e per dollar.
   - Run sensitivity ranges and a serious disproof attempt for each.
   - Apply rule D012: every store must beat "the same coolers bolted onto the ACC".
6. **End with the session output** required by `CLAUDE.md`.

## Targeted search list (claims needing primary sources)

- **C04:** seasonal winter-to-summer derate at a northern Nevada binary plant. Try NREL
  and EIA-923.
- **C11:** energy penalty of ice-making chillers (ASHRAE, CALMAC, Trane application
  guides).
- **C18 and C19:** net efficiency and parasitic fraction of air-cooled binary plants.
  Try DiPippo's *Geothermal Power Plants*, NREL GETEM documentation and Stanford
  Geothermal Workshop papers.
- **C23 and C24:** practical approach temperatures for tube and plate heat exchangers.
- **C25 and C26:** measured nighttime radiative cooling flux in deserts; the scope of
  SkyCool's products.
- **C27:** ATES deployment counts and recovery efficiency (Netherlands, IEA ECES).
- **C28:** seasonal ice ponds (Princeton, T. Taylor, 1980s) and their measured retention.
- **C40 (decision-relevant):** installed cost per m³ of large pit thermal stores. Try
  Dronninglund, Vojens and Marstal (PlanEnergi), and IEA SHC Tasks 45 and 55.
- **ARPA-E ARID final reports on OSTI:** Advanced Cooling Technologies, University of
  Cincinnati and EPRI. What was tested, the results, and why there was no follow-on.
- **ACC performance loss from wind and hot-air recirculation:** Kröger (Stellenbosch)
  and power-plant ACC field studies. This is H4's prior art.
- **ACC installed cost per MW_th/K of conductance.** This is needed for the D012
  comparison.

## Questions to bring to geothermal faculty, plant operators, or the Stanford central energy plant

1. What are a typical air-cooled binary plant's condenser approach temperature and fan
   power at design, and on a 40 °C afternoon?
2. Does real hot-day performance fall short of design? What causes the gap: wind,
   recirculation, fouling, or fans at their speed limit?
3. How is afternoon output paid: a flat PPA, time-varying prices, or capacity
   payments?
4. Are there existing ponds, aquifers or spare land on site?
5. What did the cheapest past retrofits (deluge, extra bays) cost per kW recovered?

## Environment notes

- Windows. Python is available. **CoolProp is installed** (user-approved, D008).
  Ask before installing anything else.
- Models live in `research/models/`. Each `*_output.txt` file next to a script is its
  last run.
- `night-air-pcm-design/` holds the earlier package and interactive site. Its numbers
  are internal model results.
- None of the research files are committed to git yet.
