#!/usr/bin/env bash
# Renders each view of 3d/addon-3d.html to figures/3d-<view>.png with headless Chrome.
# Run from the symposium folder:  bash src/render_3d.sh      (VIEWS="hero charge" to render a subset)
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
HERE="$(cygpath -m "$PWD")"
for v in ${VIEWS:-hero cassette charge outage controller chest}; do
  "$CHROME" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader \
    --window-size=1920,1080 --force-device-scale-factor=1 --hide-scrollbars \
    --timeout=40000 --run-all-compositor-stages-before-draw \
    --screenshot="$(cygpath -w "$PWD")\figures\3d-$v.png" \
    "file:///$HERE/3d/addon-3d.html?view=$v&shot=1" 2>&1 | grep -i written || true
done
