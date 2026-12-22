# Sources, Evidence Status, and Verification List

First pass: a few web searches on 2026-11-23. Second pass: Sure Chill, low-power components and
failure analysis, 2026-12-21. Search-result summaries and seller listings are noted as such.

## Sourced (found via search; confirm page or section before external use)

| Claim | Source | Status |
|---|---|---|
| Close to 1 billion people in low- and lower-middle-income countries are served by health-care facilities with unreliable or no electricity; ~15% of facilities in sub-Saharan Africa have no electricity; only ~40% have reliable power | WHO, World Bank, IRENA, SEforALL, *Energizing health: accelerating electricity access in health-care facilities*, Jan 2023. https://www.who.int/publications/i/item/9789240066960 ; news release https://www.who.int/news/item/14-01-2023-close-to-one-billion-people-globally-are-served-by-health-care-facilities-with-no-electricity-access-or-with-unreliable-electricity | Sourced (news release and summary); confirm the page number in the full report |
| Nostromo IceBrick: modular ice cold storage for buildings and data centres; arrays of 200–10,000 ton-hours; IceBrick360 for data centres | https://nostromo.energy/technology/icebrick ; https://nostromo.energy/img/commercial/single/Nostromo1PagerIcebrick2.pdf | Company claims, not independently verified |
| WHO PQS E003 covers refrigerators and freezers; RF03 = ice-lined; RF05 = solar direct drive (autonomy defined in hours, sites matched to autonomy); hot-zone upper temperature +43 °C; RF06 protocol has a 72 h minimum autonomy in the hot zone | https://extranet.who.int/prequal/immunization-devices/e003-refrigerators-and-freezers ; RF05.7 (Feb 2024) https://extranet.who.int/prequal/key-resources/documents/pqs-performance-specification-e003rf057-refrigerator-or-combined-0 | Search-result summary; read RF03 and RF05.7 clauses directly |
| 28 kWh_th of stored cooling per kWh_e recovered (geothermal) | Internal model, `research/HANDOFF.md` (0.036 kWh_e/kWh_th at full load) | Model result, not measured |

## Sourced in the December 2026 pass (accessed 2026-12-21)

### Prior art and incumbent

| Claim | Source | Status |
|---|---|---|
| Sure Chill mechanism: payload in a water reservoir; water is densest at ~4 °C; a cooling element in the headspace above; ice floats; no fan in the claims | US20120102994A1, granted as US 9,618,253 B2 (Ian Tansley, priority 2009-07-15, owner Sure Chill Co Ltd). https://patents.google.com/patent/US20120102994A1/en | Primary (patent text). Status "active" and expiry ~2031-05-18 are from Google Patents' estimate; confirm with a patent attorney before relying on it |
| WO2015011477A1 (later Sure Chill application) has ceased | https://patents.google.com/patent/WO2015011477A1/en | Google Patents status; confirm |
| GVR 51 Lite: PQS E003/080; holdover 89 h 43 min at +43 °C; Grade A freeze protection; 50.5 L storage; 62 × 73.5 × 151.5 cm; 85 kg; 1.63 kWh/24 h | WHO PQS E003 listing https://extranet.who.int/prequal/immunization-devices/e003-refrigerators-and-freezers ; Godrej product page https://www.godrejappliances.com/medical/gvr-51Lite.aspx | PQS listing and maker data. Confirm the product data sheet on the PQS listing before external use |
| GVR 51 Lite dealer price about ₹90,000–115,000 | IndiaMART and other seller listings, e.g. https://www.indiamart.com/proddetail/godrej-surechill-vaccine-refrigerator-gvr-51-lite-20278536333.html | Seller listings, not procurement prices; use UNICEF prices for comparisons |

### Components and physics (`low-power-outage-mode.md`)

| Claim | Source | Status |
|---|---|---|
| Lithium-ion capacitor Eaton HS1625-3R8227-R: 220 F, 3.8–2.2 V, ≈0.29 Wh, 12 µA leakage, −15 to +70 °C, $13–21 | https://www.eaton.com/us/en-us/skuPage.HS1625-3R8227-R.html ; https://www.tme.com/us/en-us/details/hs1625-3r8227-r/supercapacitors/eaton-electronics/ | Datasheet / distributor listing |
| EDLC Maxwell BCAP3000: 3.8 Wh, 460 g, leakage after 72 h | https://maxwell.com/wp-content/uploads/2022/11/3003483-EN.0_DS_3V-3000F-Cell-BCAP3000-P300.pdf | Datasheet |
| Supercapacitor life halves per +10 °C | https://abracon.com/uploads/resources/Supercapacitor-Lifetime-Explained.pdf | Manufacturer application note |
| NMC ≈65% capacity after 1 year at 40 °C, full charge | https://www.batteryuniversity.com/article/bu-808-how-to-prolong-lithium-based-batteries | Secondary source; find a peer-reviewed calendar-aging dataset |
| LFP 18650 4.8 Wh, charge 0–45 °C; LTO 18650 3.1 Wh | https://www.batteryspace.com/LiFePO4-18650-Rechargeable-Cell-3.2V-1500-mAh-4.8Wh-7.5A-Rate.aspx ; https://www.batteryspace.com/LTO-1865-Rechargeable-Cell-2.4V-1300-mAh-39A-rated-3.12Wh.aspx | Vendor listings |
| Noctua NF-A9 FLX fan curve and power | https://cdn.noctua.at/media/noctua_nf_a9_flx_infosheet_en_web.pdf | Datasheet; low-speed power is our calculation, unverified |
| Small fans have a minimum start voltage | https://nmbtc.com/white-papers/dc-brushless-cooling-fan-behavior/ | Manufacturer white paper |
| Natural-draft flow equation, discharge coefficient 0.6–0.7 | https://legacy.wbdg.org/resources/natural-ventilation ; https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir4588.pdf | Primary / government |
| Piezo fan flow and pressure limits | https://docs.lib.purdue.edu/cgi/viewcontent.cgi?article=1146&context=coolingpubs | Peer-reviewed |
| Latching solenoid and SMA wire switching energy | https://www.geeplus.com/latching-solenoids/ ; https://dynalloy.com/technical-data-wires/ | Manufacturer data; per-switch energy is our calculation |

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
| Prototype parts prices ($165–290 fan version, $275–520 chimney version) | From memory of hobby retail prices; get live quotes |
| Chimney cassette delivers 3–4 W/K per cassette by natural draft | Model assumption; the deciding bench test |
| Cold outlet plume does not freeze bottom-layer vials | Not modelled (one-node cabinet); bench test with a thermocouple grid |
| LICs mounted at 2–8 °C last ~14× longer than at 43 °C | Derived from the 10 °C rule for EDLCs; no LIC life data for this part |
| LICs below 0.3 Wh each are outside UN3508 shipping rules; Li-ion cells in equipment ship as UN3481 | From memory; check the current IATA DGR and IMDG Code |
| Latching solenoid and wax actuator prices in the failure-analysis BOM | Assumptions |
| FMEA occurrence scores | Engineering judgement; no field data |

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
8. Lithium-ion capacitor calendar life at 5 °C and 43 °C (Eaton HS series or similar).
9. Calendar-aging data for NMC and LFP cells at 35–45 °C, partial state of charge.
10. Natural convection from vertical ice slabs at low air speed: correlations for 10–15 mm channels.
11. Wax thermal actuators (automotive or HVAC) with +6 to +8 °C set points: tolerance, force, price.
12. Fan and damper failure in cold, humid enclosures (condensation, frost, bearing life).
13. IATA/IMDG rules for UN3481 and UN3508 (capacitor thresholds).
14. Prior art for gravity-discharge ice cassettes with thermostatic dampers in refrigerators.

## Questions for experts

- EPI cold-chain logistician: what holdover do clinics actually need, and would a
  retrofit ever be procured?
- Refrigeration technician: can a door-gasket port adapter seal reliably?
  Do condensation and frost block a gravity loop?
- WHO PQS: is there a route for prequalifying an add-on device?
- Refrigeration technician: does a hinged flap freeze shut on a cassette charged at −2 °C in a humid cabinet?
- Electrical engineer: is a relay in series with the host thermostat acceptable for safety certification?
