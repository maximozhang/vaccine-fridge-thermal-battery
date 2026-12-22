# Project mission

Design a low-cost, retrofittable thermal battery kit that keeps vaccines in
existing clinic fridges at +2 to +8 °C through power outages, without
freezing them, for clinics on weak or unreliable grids.

The objective is not to advocate for the kit. It is to find a defensible
design that beats the incumbent options (battery + inverter, generators,
new prequalified fridges, cold boxes), or show where and why it does not.

The earlier geothermal research question (cold storage for air-cooled binary
geothermal plants) is archived in archive/geothermal-research/. It concluded
that application is uneconomic under the examined conditions.

# Evidence rules

- Treat earlier briefs and design documents as unverified starting points,
  not established fact.
- Distinguish: sourced fact, model result, assumption, and speculation.
- Cite sources with URL/DOI, date, and page or section where available.
- Do not invent citations or claim to have read inaccessible sources.
- Do not infer commercial failure from lack of public deployment evidence.
- Do not claim novelty merely because a quick search found no match.
- If web access is unavailable, state that and prepare a targeted search list.
- Use primary technical sources where possible.

# What counts as a research idea

Every candidate must specify:
1. The exact bottleneck being addressed.
2. The proposed physical or operational mechanism.
3. The closest known prior art.
4. The material difference from that prior art.
5. Why that difference could improve a measurable outcome.
6. A back-of-envelope quantitative bound.
7. The condition that would falsify the idea.
8. The cheapest next test.

"Combine A and B" is not enough unless the interaction creates a
quantifiable advantage unavailable from either alone.

Novelty and usefulness are separate questions. Track both.

# Research method

- Audit important assumptions before ideating.
- Separate fundamental limits from site-dependent engineering constraints.
- Establish incumbent baselines before evaluating new concepts.
- Generate hypotheses from bottlenecks and prior-art failure modes.
- Prefer a few differentiated hypotheses over a long brainstorming list.
- Include a serious attempt to disprove every promising hypothesis.
- Use sensitivity analysis rather than a single optimistic scenario.
- Identify which missing measurement could change the decision.
- Stop pursuing a candidate when a clear bound eliminates it.

# Modeling rules

- Distinguish W_e, Wh_e, W_th, and Wh_th explicitly.
- Report fridge-only and kit electricity use separately.
- Include charging, fans, controller standby, storage losses, and heat-exchanger limits.
- Apply consistent system boundaries and costs to all alternatives.
- Use time-dependent weather and outage schedules when evaluating storage.
- Account for hot days, long outages, and incomplete recharge between outages.
- Track freeze risk (any time below +2 °C) as well as time above +8 °C.
- Label synthetic data. Never present it as measured appliance performance.
- Test units, conservation balances, and limiting cases.
- Report ranges and break-even thresholds, not false precision.

# Working files

Maintain, in vaccine-fridge-thermal-battery/:
- sources-and-verification.md: what is sourced, what is unverified, search list.
- Design and research notes (addon-design.md, low-power-outage-mode.md, etc.):
  record what changed and why, and what was falsified or downgraded.

Record rejected ideas so they are not repeatedly rediscovered.

# Autonomy and safety

You may inspect this workspace and write local research files,
models, and tests without asking about every minor step.

Ask before installing dependencies, accessing paid services,
running expensive jobs, modifying files outside this workspace,
or interacting with physical equipment.

# Session output

End each session with:
- What was learned.
- What was falsified or downgraded.
- The largest remaining uncertainty.
- The single most informative next action.

# Workspace map

- README.md: project overview for team members and judges.
- vaccine-fridge-thermal-battery/: the main project. Start with context-brief.md,
  then addon-design.md, low-power-outage-mode.md and failure-modes-and-technoanalysis.md.
  Models are in models/ and run
  from the repository root, e.g.
  `python vaccine-fridge-thermal-battery/models/addon_sim.py`.
- vaccine-fridge-thermal-battery/symposium/: paper, slides guide, figures, 3D model.
  Large video and audio files are kept out of git.
- archive/geothermal-research/: earlier geothermal research (research/, context/)
  and the night-air PCM design package. Its numbers are internal model results,
  not sourced facts.
