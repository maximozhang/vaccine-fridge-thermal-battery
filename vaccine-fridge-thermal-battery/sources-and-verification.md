# Sources, Evidence Status, and Verification List

Light pass only: a few web searches on 2026-11-23. No PDFs were read in full.
Search-result summaries are noted as such.

## Sourced (found via search; confirm page or section before external use)

| Claim | Source | Status |
|---|---|---|
| Close to 1 billion people in low- and lower-middle-income countries are served by health-care facilities with unreliable or no electricity; ~15% of facilities in sub-Saharan Africa have no electricity; only ~40% have reliable power | WHO, World Bank, IRENA, SEforALL, *Energizing health: accelerating electricity access in health-care facilities*, Jan 2023. https://www.who.int/publications/i/item/9789240066960 ; news release https://www.who.int/news/item/14-01-2023-close-to-one-billion-people-globally-are-served-by-health-care-facilities-with-no-electricity-access-or-with-unreliable-electricity | Sourced (news release and summary); confirm the page number in the full report |
| Nostromo IceBrick: modular ice cold storage for buildings and data centres; arrays of 200–10,000 ton-hours; IceBrick360 for data centres | https://nostromo.energy/technology/icebrick ; https://nostromo.energy/img/commercial/single/Nostromo1PagerIcebrick2.pdf | Company claims, not independently verified |
| WHO PQS E003 covers refrigerators and freezers; RF03 = ice-lined; RF05 = solar direct drive (autonomy defined in hours, sites matched to autonomy); hot-zone upper temperature +43 °C; RF06 protocol has a 72 h minimum autonomy in the hot zone | https://extranet.who.int/prequal/immunization-devices/e003-refrigerators-and-freezers ; RF05.7 (Feb 2024) https://extranet.who.int/prequal/key-resources/documents/pqs-performance-specification-e003rf057-refrigerator-or-combined-0 | Search-result summary; read RF03 and RF05.7 clauses directly |
| 28 kWh_th of stored cooling per kWh_e recovered (geothermal) | Internal model, `research/HANDOFF.md` (0.036 kWh_e/kWh_th at full load) | Model result, not measured |

## Unverified (do not use externally until checked)

| Claim | Why flagged |
|---|---|
| "Equaphase" eutectic PCM thermal storage | Two searches found no matching company. Possibly a misspelling or a private source. Confirm the name. |
| Freeze damage is a major cause of vaccine loss | Widely stated; needs a WHO or peer-reviewed citation |
| Many small clinics use domestic fridges for medicines | Needs survey data |
| Arktek, Sure Chill, Ecozen, Promethean Power as prior art | Named from memory; confirm current products and specifications |
| SDD refrigerator installed cost $3,000–6,000 | Assumption; check the UNICEF Supply Catalogue |
| Retrofit voids PQS prequalification or warranty | Ask WHO PQS or manufacturers |
| PQS freeze-protection "Grade A" clause and test method | From search snippet only |
| PCM +5 °C latent heat and cost ($4–10/kg) | Assumption; get supplier datasheets |
| All costs in `engineering-spec.md` §9 | Assumptions |

## Targeted search list

1. WHO PQS E003/RF03 (ice-lined) current specification: holdover requirement and
   test conditions.
2. WHO PQS E003/RF05.7: autonomy test method and the freeze-protection clause.
3. UNICEF Supply Catalogue: prices for SDD and ILR refrigerators and water packs.
4. Field studies of health-facility outage duration distributions (needed for F3
   and F4).
5. Measured cabinet heat-loss or holdover data for domestic and vaccine
   refrigerators (needed for F1).
6. Existing retrofit or add-on cold-storage kits for refrigerators (prior-art
   check before any novelty claim).
7. Equaphase: confirm the company name and source.

## Questions for experts

- EPI cold-chain logistician: what holdover do clinics actually need, and would a
  retrofit ever be procured?
- Refrigeration technician: can a door-gasket port adapter seal reliably?
  Do condensation and frost block a gravity loop?
- WHO PQS: is there a route for prequalifying an add-on device?
