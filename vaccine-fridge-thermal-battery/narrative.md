# Narrative: Deployable Thermal Batteries for Energy-Resilient Healthcare

Status: submission narrative. Claims flagged [VERIFY] still need a primary source
before external use. See `sources-and-verification.md`.

---

## Short version (submission text)

### Deployable Thermal Batteries for Energy-Resilient Healthcare

Access to lifesaving medicines depends on access to reliable energy. According to
the World Health Organization, close to one billion people in low- and
lower-middle-income countries are served by health-care facilities with unreliable
electricity or none at all (WHO, World Bank, IRENA, SEforALL, *Energizing health*,
January 2023). Rural communities are the most exposed, because temperature-sensitive
medicines and vaccines need uninterrupted refrigeration where energy infrastructure
is weakest.

Recent commercial thermal energy storage, including Nostromo's IceBrick and
Equaphase's eutectic phase-change material systems [VERIFY: Equaphase], shows that
cooling can be stored directly instead of storing electricity in batteries to run
a compressor later.

We propose adapting these architectures into affordable, modular, rapidly
deployable thermal batteries for medical cold-chain equipment. The module stores
cold whenever grid or solar electricity is available. During outages or constrained
supply it holds the existing refrigerator at its controlled +2 to +8 °C storage
temperature.

Integrated thermal-storage vaccine refrigerators already exist. Our approach
differs: we are investigating retrofittable modules that add thermal resilience to
refrigerators clinics already own. This could reduce equipment replacement and
reliance on expensive electrical batteries and diesel generators.

Our objective is to decouple medical refrigeration from continuous electricity
availability, improving healthcare access and energy resilience in underserved
communities.

---

## Long version (how we got here)

### 1. Where we started: geothermal plants

We first investigated night-regenerated phase-change material (PCM) storage to
recover hot-weather output losses at air-cooled binary geothermal plants. Our
preliminary thermodynamic analysis found a fundamental mismatch. Each kWh_th of
stored cooling recovered only about 0.036 kWh_e at full load, so roughly
**28 kWh_th of stored cooling buys back 1 kWh_e**. Alongside the plant's existing
air-cooled condenser the yield fell further, to about 0.0175 kWh_e per kWh_th
(≈57:1). (Model results, `research/HANDOFF.md`; these are internal model
outputs, not measured plant data.)

At that ratio, storage would have to cost under about $4–17 per kWh_th installed.
The heat-rejection duty is very large, and evaporative cooling is a cheap
competitor. The application is commercially unattractive under the conditions we
modelled. Work on the geothermal question continues separately in this repository.

### 2. What the geothermal result taught us

The geothermal problem failed because stored cold was converted into a *small
increment of electricity* through a heat engine. That conversion is where the
28:1 penalty comes from.

Medical refrigeration is the opposite case. Stored cold *is* the end product. One
kWh_th from the module is one kWh_th the refrigerator does not have to make, with no
heat engine in between. Measured against a battery, each kWh_th stored replaces
roughly 1/COP ≈ 0.5–0.9 kWh_e of battery capacity, plus inverter standby losses
(model result, `models/tbm_model.py` Steps 1 and 6). The value per kWh_th is also
far higher, because a failed refrigerator can mean discarded vaccines and
cancelled immunisation sessions, not just lost revenue.

### 3. Commercial precedent

- **Nostromo IceBrick:** modular ice-based cold thermal storage, charged off-peak
  and discharged into a building or data-centre chilled-water loop. Company
  materials describe arrays from 200 to 10,000 ton-hours. Source:
  nostromo.energy/technology/icebrick (company claims, not independently verified).
- **Equaphase:** eutectic PCM thermal storage [VERIFY: we could not find a public
  source with this name; confirm the company name and a datasheet before using it].

Both target large buildings and data centres. Neither addresses small,
distributed, safety-critical cold storage.

### 4. The pivot: medical cold-chain resilience

Vaccines and many medicines must stay between +2 and +8 °C. Freezing is often as
damaging as heat for freeze-sensitive vaccines [VERIFY: cite WHO freeze-damage
guidance]. Rural clinics face grid outages, daily load-shedding, or no grid at
all. Today's backups are each imperfect:

- **Electrical batteries + inverter:** cost scales with every extra hour, they
  degrade quickly in heat, and they are a theft risk.
- **Diesel or petrol generators:** fuel logistics, noise, maintenance, and they
  need someone present when the outage starts.
- **Replacing the fridge** with a WHO-prequalified ice-lined or solar
  direct-drive (SDD) refrigerator: technically proven, but every site needs a new
  appliance [VERIFY: installed cost range].

### 5. Our proposal

A **Thermal Battery Module (TBM)**: an insulated cold store that attaches to an
existing refrigerator, charged by its own small compressor from grid or solar when
power is available. During an outage, a thermostatic damper releases cold into the
cabinet only when it is needed. See `engineering-spec.md` for the design and
`model-walkthrough.md` for the step-by-step model.

What the first-pass model says (synthetic weather and outages; assumed
appliance parameters; not measured performance):

- A chest vaccine fridge needs about **2.3 kWh_th (≈30 kg of ice, ≈50 standard
  0.6 L water packs) for 72 h** of holdover at a constant 43 °C.
- In simulated daily load-shedding, a 72-hour outage, a random weak grid, and a
  no-grid solar-only case, the module kept the cabinet within +2 to +8 °C
  **100% of the time** for the chest fridge. The same fridge without it spent
  27–98% of the time out of range.
- Each extra day of holdover costs about **$25–63 in water packs and enclosure**,
  against **$240–620 in lithium-ion capacity**. Because the module has fixed costs,
  it only beats a battery-plus-inverter system on upfront cost once the required
  holdover reaches **about 40 h** (mid-range assumptions; 24–48 h across the tabulated points).
- The module **increases** total electricity use, because of its own shell losses
  and its colder evaporator. Resilience, not efficiency, is the benefit.

### 6. What would prove us wrong

- Real clinic fridges leak heat so fast (UA > ~2 W/K) that the module stops being
  "clip-on".
- The ice variant cannot keep the air it returns to the cabinet above 0 °C, so
  vaccines near the inlet freeze.
- Installed cost does not beat a battery-plus-inverter system at the holdover
  clinics actually need.
- Modifying a prequalified fridge voids its approval, and immunisation
  programmes will not buy it. That would confine the market to pharmacy,
  insulin, and laboratory fridges.

The cheapest next test is to instrument two real refrigerators. Measure the cabinet
UA with a power-off warm-up test, then bench-test a 10 kg ice module with a
thermostatic damper. Log the returned-air temperature and holdover.
