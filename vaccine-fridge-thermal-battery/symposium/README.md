# Symposium Package (add-on design, v0.2)

| Path | What it is |
|---|---|
| `paper.md` | Symposium paper: design, methods, results, proof plan, impact, future microgrid |
| `slide-guide.md` | 13-slide talk outline with figure, talking points and Q&A for each slide |
| `figures/` | 22 slide-ready PNGs (1920 × 1080): 6 3D renders + 16 charts and diagrams (SVG sources included) |
| `3d/addon-3d.html` | Interactive 3D model of the controller + cassette (open in a browser; loads three.js from a CDN) |
| `video/tbm_pitch_final.mp4` | **Final pitch video** (1:44): your voiceover (pt1 + pt2) synced to the shots, plus soft generated music; notes in `video/final-cut-notes.md` |
| `video/tbm_pitch_silent.mp4` | Earlier silent cut (original timing), with `video/vo-timing.md` |
| `src/make_figures.py` | Regenerates the charts from live runs of `../models/addon_sim.py` (toolkit in `src/figkit.py`) |
| `src/render_3d.sh` | Re-renders the 3D views with headless Chrome |
| `src/build_video.py` | Rebuilds the silent video from stock clips + renders + figures |
| `src/build_final_video.py` | Re-cuts the picture to the recorded voiceover, generates the music, mixes and exports the final video |
| `src/make_figures_v1_lid_design.py.bak` | Old v0.1 (lid design) figure script, kept for reference only |

## Regenerate (from the project root)

```
python "vaccine-fridge-thermal-battery/symposium/src/make_figures.py"
cd "vaccine-fridge-thermal-battery/symposium" && bash src/render_3d.sh && cd ../..
python "vaccine-fridge-thermal-battery/symposium/src/build_video.py"
```

## Evidence labels

- **3D models:** design-target geometry, not a built prototype.
- **Charts:** model results from assumed fridge parameters and synthetic weather and outages.
- **Kit prices:** estimates. Only the benchmark rows marked UNICEF come from published price data.
