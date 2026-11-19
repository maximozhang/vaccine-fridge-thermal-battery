# Night-air cooling battery: Global Sustainability Challenge

A thermal battery that stores "cold" in paraffin wax: cool night air freezes the wax, and on hot afternoons the wax cools an industrial water loop (geothermal auxiliary condenser or data-center facility water) when the outdoor dry cooler can't.

## Contents

| Path | What it is |
|---|---|
| `Cooling battery design/site/` | **Interactive visual guide + idea board.** Open `index.html` in a browser; no install needed. |
| `Cooling battery design/Cooling battery engineering design.html` | Full engineering design report |
| `Cooling battery design/check_design.py` | Discharge and night-recharge model (Python standard library) |
| `Cooling battery design/*.csv` | July 2023 airport temperatures, Winnemucca NV and Phoenix AZ (Iowa Environmental Mesonet) |
| `Cooling battery design/drawings/` | Eight concept drawings (SVG) |
| `Geothermal cooling engineering brief.docx`, `Industrial cooling research brief.md` | Earlier research briefs |

## Reproduce the numbers

```
node "Cooling battery design/site/tools/verify.js"       # JS model vs the Python model (all checks must pass)
node "Cooling battery design/site/tools/ideas_calc.js"   # numbers behind the Ideas board
node "Cooling battery design/site/tools/bayarea_calc.js" # Bay Area summer screening
```

All performance figures are screening estimates from the model, not measurements.
