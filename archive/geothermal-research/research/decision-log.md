# Decision log

## 2026-11-23

- **D001. Research charter adopted.** It is in `CLAUDE.md`, with the starting
  hypothesis in `context/problem-brief.md` and working files in `research/`.
  *Why:* the earlier work combined existing products without a clear
  bottleneck or test. The charter forces each idea through the 8-point test.
- **D002. Target narrowed to air-cooled binary geothermal plants.**
  The data-center warm loop is deprioritized (D-B).
  *Why:* the geothermal derate is documented by NREL (C01). The data-center
  trend toward 40–45 °C supply shrinks the need (C29).
- **D003. H0 (night-air paraffin PCM) downgraded, not rejected.**
  *Why:* plain chilled water likely matches it at geothermal temperature gaps
  (C31, speculation). This must be tested before final rejection.
- **D004. H3 (sky cooling) downgraded to a top-off role.**
  *Why:* the area bound (E001) is 26–64 ha for the full daily store.
- **D005. Gate G0, the recovery ratio, set as the first decision gate.**
  *Why:* every storage hypothesis scales with it, and it has not been computed
  (C22 is speculation).
- **D006. Generic electric ice storage deprioritized (D-A).**
  *Why:* the field is mature and crowded, and no technical edge was identified.
  This is a market reason, not a physics limit.
- **D007. The model site is still open; Winnemucca is not a decision.**
  Winnemucca, NV appeared only because the earlier design package used July
  2023 airport temperatures from there (Iowa Environmental Mesonet) as a
  cool-night contrast to Phoenix. The site will be the weather station nearest
  a real air-cooled binary plant, with at least a full year of hourly data.
  The seasonal hypothesis (H1) needs winter data.
- **D008. CoolProp installed** (pip, user-approved) for binary-cycle
  properties. Check: isobutane saturation pressure at 30 °C = 4.05 bar.
- **D009. Team priorities set.** In order: water-free heat rejection at high
  ambient (very high), retrofit without replacing equipment (high), recovering
  temperature-dependent generation losses (high). The headline metric is net
  kWh_e per dollar.
  *Why:* this is the team's direction. It makes evaporative fixes baselines
  rather than candidates, and it favors add-on hardware. It also widens the
  scope from geothermal to any dry-cooled plant; geothermal stays the first
  test case.
- **D010. H4 added (recover the existing ACC's real-world losses).**
  *Why:* it fits all three priorities, works every hot hour, and avoids the
  0.036 kWh_e per kWh_th storage penalty (E002).
- **D011. Real-time chiller boost rejected; borehole-field sink rejected; H5 (cheap pit store) added.**
  *Why:* E003. The chiller fails because Carnot COP 15 is below the required 28. The borehole field
  needs >500 km of borehole. Pit-store volume cost appears to fall inside the break-even window,
  pending a source.
- **D012. Comparison added for every storage idea.** Each storage hypothesis must beat "the same
  charging coolers added to the ACC" on net kWh_e per dollar.
- **D013. External review checked and partly corrected (E004).**
  Its full-load arithmetic is right: 521 MWh_th, 18.6 MWh_e, ~45,000 m³. One label is wrong:
  13.1 MW_e is "condensing at 30 °C", not "night".
  Its claim that partial duty dramatically cuts storage is **not supported**: R halves, and the gain
  per m³ is only ~30%.
  The new general rule R ≈ (dW/dTc)/G_acc makes the ACC's conductance the key site variable.
  Plant selection and H4 move up.
- **D014. Option A (H6) and the pit store (H5) are rejected for the examined conditions (E005).**
  *Why:*
  - The night-charging parasitics cancel 40–70% of the recovered output.
  - Same-cost ACC bays dominate at every size.
  - Deluge is ~2–40× cheaper per MWh_e.
  - Price dispatch is worth ~$15–40k/yr against a $0.15–1.7M/yr gap.

  Reopening it needs a free cold sink, capacity value above ~$700/kW-yr, or charging
  parasitics below ~0.005 kWh_e/kWh_th.
- **D015. Evidence upgraded from full texts of NREL 58024, 48765 and 32394** (C46–C50).
  - C01, C03 and C04 now have locators and are model statements.
  - The only measured derate found is the 250 kW RMOTC unit: ~60% Nov–Aug.
  - NREL already valued recovered output with TOD factors, so price awareness is not new.
- **D016. For the one NV PPA read (NV Energy–Ormat, C53), the price is flat with no TOD.**
  *Why it matters:* hourly price optimisation has ~zero value at Nevada plants on such
  contracts. Other contracts are unverified.
- **D017. Framing change.**
  - **The derate is not a market failure.** Added water-free condenser capacity sits near
    break-even at flat PPA prices. The derate looks like an economically chosen design
    outcome, not an unsolved problem.
  - **What could still work:** a remaining opportunity must be cheaper than ACC bays per
    MWh_e. Candidates are H4 (recovering ACC underperformance), or cutting deluge's water
    and corrosion cost.
- **D018. Pass 001: HB1 (brine time shift) and HB2 (solar-thermal boost) rejected.**
  *Why:*
  - HB1 fails its pre-set criterion. Its premise is contradicted by evidence, and prior art
    points the opposite way.
  - HB2 is dominated by PV and is already demonstrated.
- **D019. The model plant is flagged as unrepresentative (C62).**
  - Measured NV seasonal derates are 1.5 to 2.5 times the model's.
  - Before more add-on screening, the measured-versus-model derate gap must be explained.
    Suggested topic for Pass 002.
  - *Why:* any addressable share of that gap (H4: fan limits, recirculation, injection limits)
    needs no storage, and it could be larger than every add-on screened so far.
