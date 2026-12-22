# Archive: geothermal and night-air cooling research

Earlier work that led to the vaccine-fridge project. **Not the current project goal**; kept for reference.
The current project is in [`../../vaccine-fridge-thermal-battery/`](../../vaccine-fridge-thermal-battery/).

**Main result:** storing cold to recover hot-weather output at air-cooled binary geothermal plants needed
about 28–57 kWh of stored cold per kWh of electricity recovered (internal model results), which is
uneconomic under the conditions examined.

| Path | What it is |
|---|---|
| `context/problem-brief.md` | Starting hypothesis for the geothermal question (unverified) |
| `research/` | Geothermal research files: `HANDOFF.md`, claims, prior art, hypotheses, logs, models |
| `night-air-pcm-design/` | Night-air paraffin (PCM) cooling battery design: report, model, drawings, interactive site (`site/index.html`) |
| `night-air-pcm-design-package.zip` | Zipped copy of an earlier version of that design package |
| `geothermal-cooling-engineering-brief.docx`, `industrial-cooling-research-brief.md` | Early research briefs |

## Reproduce the night-air design numbers

Run from the repository root:

```
node archive/geothermal-research/night-air-pcm-design/site/tools/verify.js
node archive/geothermal-research/night-air-pcm-design/site/tools/ideas_calc.js
node archive/geothermal-research/night-air-pcm-design/site/tools/bayarea_calc.js
python archive/geothermal-research/research/models/bounds.py
```

All figures here are screening estimates from models, not measurements.
