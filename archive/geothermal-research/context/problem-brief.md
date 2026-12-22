# Problem brief: hot-weather output loss at air-cooled binary geothermal plants

**Status:** unverified starting hypothesis (see `CLAUDE.md`, Evidence rules).
**Written:** 2026-11-23. **Web access:** available this session. Most sources
below were read **only as search-result summaries**, not full text, so page and
section locators are mostly still missing. They are marked as such.

**Tags:** **[F]** sourced fact · **[M]** model result · **[A]** assumption ·
**[S]** speculation. `Cxx` refers to a row in `research/claims.csv`.

---

## 1. Problem statement

Air-cooled binary (organic Rankine cycle) geothermal plants reject heat to dry
air. When the dry-bulb temperature rises, condensing temperature and turbine
back-pressure rise and net output falls. That happens on hot afternoons, which
are often high-value hours.

**Research question:** can low-cost thermal storage, or a different
heat-rejection architecture, recover enough of that lost **net** electric
output (kWh_e) to beat the incumbent fixes on cost? If not, under what
conditions does the answer become no?

**Headline metric:** additional **net kWh_e per dollar** invested, not kWh_th stored.

**Team priorities (set 2026-11-23, D009):**

| Priority | Problem framing | Role |
|---|---|---|
| Very high | Water-free industrial heat rejection at high ambient temperatures | Constraint: rules out evaporative fixes (deluge, pre-cooling) as the answer. They remain baselines to beat. |
| High | Retrofit existing cooling infrastructure without replacing equipment | Deployment form: add-on to an existing ACC and cycle |
| High | Recover temperature-dependent power generation losses | Value: only output recovered on hot hours counts |

**Physics consequence [M/A]:** with no water, nothing can reject heat in real
time below the current dry-bulb temperature. The only routes left are:
- **Time:** stored cold.
- **Place:** ground or a water body.
- **Different physics:** sky radiation.
- **Hardware:** a smaller approach temperature or lower fan power, including
  recovering losses the existing ACC already suffers relative to its design.

## 2. What is claimed about the problem

| # | Claim | Tag | Notes |
|---|---|---|---|
| C01 | Above ~30 °C ambient, air-cooled binary output may drop by more than 50% | [F] | NREL 2013 (58024). Summary only, page not located |
| C04 | A northern Nevada plant loses ~50% of output from winter to summer | [F]? | Recalled from NREL material. **Source and page need locating** |
| C02 | Deluge cooling is among the least-cost supplements. Limiting water use to under ~1,000 h/yr still boosts output in high-demand periods | [F] | NREL 2013. Summary only |
| C03 | As of 2013, no geothermal plant ran hybrid wet/dry cooling routinely | [F] | NREL. Summary only. May be out of date |
| C32 | Flat-price PPAs reduce the value of recovering afternoon output | [S] | Unverified. Determines value per kWh_e |

## 3. Incumbent baselines (to establish before judging any new concept)

Every alternative needs the same system boundary: net kWh_e recovered per year,
capex, water use, and parasitic power. **None of these baselines has been
quantified yet.**

| Baseline | Mechanism | Known so far |
|---|---|---|
| Do nothing | Accept the derate | C01 |
| Deluge or spray on the air-cooled condenser (ACC) | Evaporatively cool fins or inlet air on peak hours | Least-cost supplement per NREL (C02) |
| Evaporative pre-cooling of inlet air (media or fogging) | Lowers inlet air toward wet-bulb | Not yet sourced |
| Oversized ACC (more bays or fans) | More area, so lower approach every hour | Not yet costed. Strong competitor because it helps all hours, not just peaks [A] |
| Hybrid wet/dry condenser | Parallel water-cooled section | NREL 2013 (C03) |
| Chilled-water storage (daily) | Night-cooled tank carries part of the afternoon duty | Modeled for solar thermal power plants (C15). No geothermal field data found |

## 4. Prior art directly on storage for dry cooling

- **ARPA-E ARID (2015, ~$30M program)** funded storage concepts for power-plant
  dry cooling [F, C13]:
  - Advanced Cooling Technologies: salt-hydrate PCM plus heat pipes, rejecting at night.
  - University of Cincinnati: PCM pre-cooling of ACC inlet air.
  - EPRI: rotating mesh heat exchanger with encapsulated paraffin.

  The published figures are projections (for example, the ACT project projected 30% lower air-cooling capex) [F, C14]. **No final results
  were found in one search. Per the rules this is not evidence of failure.**
  Locating the final reports on OSTI is a priority.
- **Night cool storage for dry-cooled solar thermal power plants**
  (Applied Energy, 2011): a modeling study. It finds a benefit at ~20 °C diurnal
  swings [F, abstract only, C15].
- **East Mesa 500 kW direct-contact binary pilot (1978–83)**: isobutane in
  direct contact with brine on the *evaporator* side. It ran 700+ h with a scale
  inhibitor [F, C16]. Condenser field tests ran below lab performance, and
  working-fluid impurities degraded heat transfer [F, C17].
- **Adjacent, buildings:** CALMAC ice-on-coil, Nostromo IceBrick (water in
  ~2 L capsules with a nucleating agent), Ice Energy. Buildings' TES barriers
  are mostly upfront cost, misaligned incentives and trust; the technology is
  mature [F, C12]. These cases inform hardware, not plant economics.

## 5. Fundamental limits vs site-dependent constraints

**Fundamental (physics; can't be engineered away):**
- Latent heat per kg is bounded by bond energies. Water and ice (334 kJ/kg) are
  near the top among cheap, safe media, so no 10× material exists [F, textbook].
- Cold near ambient carries little exergy: W/Q ≈ T0/T − 1 ≈ 7% for 20 °C water
  on a 40 °C day. Storage cost per kWh_th must therefore be very low [M, textbook relation].
- Dry charging can't go below the dry-bulb temperature. Evaporative charging
  can't go below the wet-bulb.
- Water evaporated per kWh_th of evaporative cooling is fixed by the heat of
  vaporization: about 1.5 kg per kWh_th [F, textbook].
- Each heat-exchanger crossing costs a finite approach temperature. Storage
  adds at least one extra crossing compared with direct air cooling.

**Site-dependent (engineering; varies by plant):**
- Diurnal swing and how hot days correlate with hot nights (the recharge
  deficit in heat waves).
- dP_net/dT_cond for the specific cycle, working fluid and turbine.
- Land, water rights, hydrogeology, and the price profile.

## 6. Order of magnitude [M] (`research/models/bounds.py`; all inputs are [A])

Illustrative 20 MW_e **net** plant. Assumptions: net efficiency 10–13% on heat
input, parasitics 15–30% of gross (C18, C19).

| Quantity | Range | Central |
|---|---|---|
| Heat rejected | 125–176 MW_th | 142 MW_th |
| Daily store for 20–40% of rejection over 4–8 h | 100–565 MWh_th | 255 MWh_th |
| As chilled water, ΔT 5–15 K | 14,600–43,900 m³ | ~22,000 m³ at 10 K (≈ 5.8 M gal) |
| As ice (latent only) | — | ~3,000 m³, but needs sub-zero charging |
| Seasonal cold, 800–1,500 hot h/yr | 23–85 GWh_th | 43 GWh_th |

**Recovery ratio R** (kWh_e recovered per kWh_th sent to the supplement).
These are simple-model results, and the next session must re-derive them
independently:
- **Full-load store, condensing 50 → 30 °C:** R ≈ 0.036 [M, E002, C22].
  The cycle gains ~1.5% output per K (C35).
- **Partial-duty store in parallel with the ACC while Tc > ambient:**
  R ≈ (dW/dTc)/G_acc ≈ 0.0175 [M, E004, C42, C43]. The same rule applies to
  deluge cooling.
- **Break-even installed cost:** about $4–17 per kWh_th, or $37–224 per m³ of
  water [M, C36, C45]. All inputs are assumed.

## 7. Assumptions to audit first (ranked by decision leverage)

1. dP_net/dT_cond for a representative isobutane or isopentane binary cycle:
   gross and net separately, including ACC fan power.
2. The value profile of afternoon kWh_e at real plants (PPA structure, C32).
3. Cost and performance of the cheapest incumbent (deluge, oversized ACC) on
   the same boundary.
4. Recharge deficit on hot nights at a real site. Use hourly measured weather,
   not synthetic weather. **No site is chosen yet.** The repo already holds
   July 2023 Winnemucca, NV and Phoenix, AZ data from the earlier package, but
   that is one month only. Pick the weather station nearest a real air-cooled
   binary plant and use at least a full year (D007).
5. Practical approach temperature per heat-exchanger crossing: assumed
   3–5 K for tube types (C23), possibly 1–2 K for plate types (C24).

## 8. Candidate hypotheses (details in `research/hypotheses.md`)

- **H0, the original night-air paraffin PCM battery.** Downgraded pending a
  test. A plain chilled-water tank may match it at geothermal temperature gaps
  [S, C31].
- **H1, seasonal cold.** Winter-made ice, or winter-chilled water stored in an
  aquifer, used on summer afternoons. It targets the winter-to-summer derate
  and the hot-night recharge problem.
- **H2, direct-contact condensing into the cold store.** It removes one wall
  crossing. Serious disproof risk: dissolved air in the store becoming
  non-condensable gas in the cycle (C33).
- **H3, radiative sky cooling to top off the store below ambient.** Downgraded
  by the area bound: 26–64 ha to supply all the cold, 5–13 ha for 20% [M].
  Close prior art probably exists (C26, needs a source).
- **H4, recover the existing ACC's real-world losses** (wind, recirculation,
  fouling, fan limits). It fits all three priorities, and E004 suggests plants with low ACC
  conductance gain the most.
- **H5, an earthworks-cheap lined pit store** charged by night dry coolers.
  Its volume cost may fall inside the break-even window (C40, needs a source).
  It must beat the same coolers added to the ACC (D012).

Rejected: real-time chiller boost (COP needed 28 > Carnot 15, C38); borehole
field as the bulk sink (>500 km of borehole, C39).

Deprioritized for market reasons, not physics (recorded so they aren't
rediscovered):
- Generic electric-charged ice storage: crowded, mature.
- The data-center warm-water niche: supply temperatures are trending to
  40–45 °C [F, C29].

## 9. The measurements that would most change the decision

1. **Real ACC conductance and hot-day deficit** for actual air-cooled binary
   plants: condenser pressure or temperature versus dry-bulb, compared with design.
   It sets R for every supplement (C43) and sizes H4.
2. **Installed cost of the cheapest cold-water store** (pit or pond), including
   heat exchanger and night charging, against $37–224 per m³ (C45).
3. **The value of hot-afternoon kWh_e** at real plants (PPA structure, C32).

## Sources (accessed 2026-11-23; "summary" = read through search results only)

- NREL, *Hybrid Cooling for Geothermal Power Plants* (2013): https://docs.nrel.gov/docs/fy13osti/58024.pdf (summary)
- NREL, hybrid cooling for low-temperature geothermal (2011): https://docs.nrel.gov/docs/fy11osti/48765.pdf (summary)
- NREL, evaporative enhancement of air-cooled geothermal (2002): https://docs.nrel.gov/docs/fy02osti/32394.pdf (summary)
- INL, air-cooled condensers for next-generation geothermal: https://inldigitallibrary.inl.gov/sites/sti/sti/4886682.pdf (summary)
- INL, hybrid air-cooled flash/binary cycle: https://inldigitallibrary.inl.gov/sites/sti/sti/3303763.pdf (summary)
- ARPA-E ARID program: https://arpa-e.energy.gov/programs-and-initiatives/view-all-programs/arid (summary)
- ARPA-E, Cool Storage for Supplemental Cooling (ACT): https://arpa-e.energy.gov/programs-and-initiatives/search-all-projects/cool-storage-supplemental-cooling (summary)
- ARPA-E, Air-Cooled Condenser and Storage System (U. Cincinnati): https://arpa-e.energy.gov/programs-and-initiatives/search-all-projects/air-cooled-condenser-and-storage-system (summary)
- ARPA-E, Enhanced Air-Cooled Heat Exchanger (EPRI): https://arpa-e.energy.gov/programs-and-initiatives/search-all-projects/enhanced-air-cooled-heat-exchanger (summary)
- Green Car Congress, ARPA-E ARID awards (May 2015): https://www.greencarcongress.com/2015/05/20150515-arpae.html (summary)
- Dry cooling with night cool storage, Applied Energy (2011): https://www.sciencedirect.com/science/article/abs/pii/S0306261911007276 (abstract)
- East Mesa 500 kW direct-contact plant review: https://www.osti.gov/biblio/838142 (summary)
- East Mesa 2- and 40-tube condenser field tests: https://www.osti.gov/biblio/5244525 (summary)
- ACEEE, *Thermal Energy Storage Now!* (2026): https://www.aceee.org/wp-content/uploads/2026/08/thermal-energy-storage-now-activating-heat.pdf (summary)
- Nostromo, IceBrick technology explained: https://nostromo.energy/blogs/icebrick-technology-explained (summary)
- Energy-Storage.News, DOE $305M conditional commitment to Nostromo (Dec 2024): https://www.energy-storage.news/us-doe-announces-provisional-us305-million-loan-to-nostromo-icebrick/ (summary)
- Stanford Geothermal Workshop 2024, ACC techno-economic comparison: https://pangea.stanford.edu/ERE/db/GeoConf/papers/SGW/2024/Galieti.pdf (summary)
