# Night-air cooling battery: visual guide + idea lab

Open `index.html` by double-clicking it. There's no server and no build step; data loads through `<script>` files in `data/`.

| File | What it is |
|---|---|
| `js/model.js` | Line-by-line JavaScript port of `../check_design.py` (discharge + night recharge) |
| `ideas.js` | Built-in Ideas board cards. Append an object to `window.IDEAS` to add one |
| `data/*.js` | Generated from the CSVs by `tools/build_data.py` |
| `tools/verify.js` | `node site/tools/verify.js` runs the Python model and compares every number with the JS port |
| `tools/ideas_calc.js` | `node site/tools/ideas_calc.js` reproduces every number on the Ideas board (output in `tools/ideas_calc_output.txt`) |
| `tools/data/` | Extra hourly airport data (Iowa Environmental Mesonet) downloaded for the idea calculations: dew points, plus June–September 2023/2024 for 7 stations |

Ideas you add in the browser live in that browser's localStorage. Use **Export my ideas (JSON)** to keep or share them, and **Import JSON** to load them back.
