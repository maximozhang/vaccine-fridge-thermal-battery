/* =====================================================================
   IDEAS BOARD DATA. Add a card by appending an object to window.IDEAS.
   Fields:
     id        unique string
     title     short name
     targets   any of: 'hot-nights', 'fan-electricity', 'tank-comparison', 'novelty', 'cost'
     hurts     (optional) weaknesses this idea makes worse, same keys
     status    'untested' | 'promising' | 'ruled-out'
     effect    one-line rough estimate of the effect
     verdict   one honest sentence
     diagram   SVG string, or a function returning one (viewBox 0 0 420 200 fits the card)
     calc      HTML with the back-of-envelope calculation
   Numbers below come from tools/ideas_calc.js, which uses the same verified
   model (js/model.js) as the rest of the site. [NEW A] marks assumptions
   that are ours, not the report's.
   ===================================================================== */
(function () {
  var K = { warm: '#d93a3a', cool: '#2563d9', air: '#14a3a3', wax: '#f2a516', neu: '#8b3fd9', neuSoft: '#efe5fb', ex: '#9aa3ad', exSoft: '#e8ebee', ink: '#17212b', ink2: '#4a5563', ink3: '#7b8592', good: '#1f8a4c', bad: '#c62828' };
  function svg(inner) {
    return '<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, Segoe UI, Arial, sans-serif">' +
      '<defs>' + [['a', K.air], ['c', K.cool], ['w', K.warm]].map(function (m) { return '<marker id="ia-' + m[0] + '" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L8,4 L0,8 Z" fill="' + m[1] + '"/></marker>'; }).join('') + '</defs>' + inner + '</svg>';
  }
  function t(x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 12) + '" font-weight="' + (o.w || 600) + '" fill="' + (o.c || K.ink2) + '" text-anchor="' + (o.a || 'start') + '">' + s + '</text>'; }
  function fan(cx, cy, r, c) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" stroke="' + c + '" stroke-width="2"/><path d="M' + cx + ',' + cy + ' l' + r * 0.2 + ',-' + r * 0.8 + ' l-' + r * 0.4 + ',0z M' + cx + ',' + cy + ' l' + r * 0.6 + ',' + r * 0.5 + ' l-' + r * 0.2 + ',' + r * 0.3 + 'z M' + cx + ',' + cy + ' l-' + r * 0.7 + ',' + r * 0.3 + ' l' + r * 0.1 + ',' + r * 0.35 + 'z" fill="' + c + '"/>'; }

  window.IDEAS = [
    {
      id: 'slow-fan',
      title: 'Slow the fan down, and stop it when the wax is full',
      targets: ['fan-electricity', 'tank-comparison'],
      status: 'promising',
      effect: 'Fan energy 14 → ~1.9 Wh per night (−86%). Geothermal event 700 → ~120 kWh, below the tank (252) and the bigger dry cooler (132).',
      verdict: 'Best single fix for the electricity problem, and it costs only controls. It does nothing for hot nights: Nevada\'s Jul 23 shortfall stays at 71 Wh.',
      diagram: function () {
        var X = function (s) { return 50 + s * 330; }, Y = function (v) { return 170 - v * 140; };
        var heat = [], p2 = [], p3 = [];
        for (var i = 1; i <= 50; i++) {
          var sp = i / 50, c = 13.82 * sp, k = c * (1 - Math.exp(-7.07 / c)) / 5.535;
          heat.push(X(sp) + ',' + Y(k)); p2.push(X(sp) + ',' + Y(sp * sp)); p3.push(X(sp) + ',' + Y(sp * sp * sp));
        }
        return svg('<line x1="50" y1="170" x2="385" y2="170" stroke="#d9dee4"/><line x1="50" y1="30" x2="50" y2="170" stroke="#d9dee4"/>' +
          '<polyline points="' + heat.join(' ') + '" fill="none" stroke="' + K.air + '" stroke-width="3.5"/>' +
          '<polyline points="' + p2.join(' ') + '" fill="none" stroke="' + K.neu + '" stroke-width="2.5"/>' +
          '<polyline points="' + p3.join(' ') + '" fill="none" stroke="' + K.neu + '" stroke-width="2" stroke-dasharray="4 3"/>' +
          '<line x1="' + X(0.4) + '" y1="30" x2="' + X(0.4) + '" y2="170" stroke="' + K.ink3 + '" stroke-dasharray="3 3"/>' +
          '<circle cx="' + X(0.4) + '" cy="' + Y(0.72) + '" r="5" fill="' + K.air + '"/><circle cx="' + X(0.4) + '" cy="' + Y(0.16) + '" r="5" fill="' + K.neu + '"/>' +
          t(X(0.4) - 8, Y(0.72) - 8, 'heat removal: 72%', { c: K.air, w: 700, a: 'end' }) + t(X(0.4) + 8, Y(0.16) + 16, 'fan power: 16%', { c: K.neu, w: 700 }) +
          t(217, 192, 'fan speed (airflow), 0 → 100%', { a: 'middle', c: K.ink3 }) + t(54, 24, 'share of full-speed value', { c: K.ink3 }) +
          t(270, 120, 'solid: power ∝ speed²', { c: K.neu, size: 11 }) + t(270, 134, 'dashed: ∝ speed³', { c: K.neu, size: 11 }) + t(X(0.4), 182, '40%', { a: 'middle', c: K.ink2, w: 700 }));
      },
      calc: '<p>Air-side heat removal uses the report\'s formula with a fixed air-side conductance UA = 7.07 W/K: <span class="eq">K = C·(1 − e<sup>−UA/C</sup>)</span>, where C = 13.82 W/K × speed. At 40% speed C = 5.53 W/K and K = 3.99 W/K, still <b>72%</b> of full speed. Fan power scales as speed² (laminar flow in 8 mm gaps) to speed³ (turbulent filter/dampers) [NEW A], so 40% speed costs 16% (or 6%) of 1.75 W.</p>' +
        '<p>Controller: run at 40% speed; switch to full speed only on nights a forecast says 40% can\'t refill [NEW A: perfect forecast]; stop when full (the report\'s own rule). Replayed over the five Nevada heat-wave nights:</p>' +
        '<table><tr><th>Strategy</th><th>Fan Wh/night</th><th>Geothermal kWh/event</th><th>Data center</th></tr>' +
        '<tr><td>Report budget, 8 h full speed</td><td>14</td><td>700</td><td>36.6</td></tr>' +
        '<tr><td>Full speed, stop when full</td><td>6.7</td><td>352</td><td>18.3</td></tr>' +
        '<tr><td><b>Adaptive 40% / 100%</b></td><td><b>1.9</b></td><td><b>120</b> (66 if ∝ speed³)</td><td><b>6.3</b> (3.4)</td></tr></table>' +
        '<p>Mornings stay 120/120/39/120/120 Wh, the same as the report. Field figures scale the report\'s 670 kWh fan line by the desk fan-energy ratio, and the pump (14.24) and controls (16.08) are unchanged. Comparison: tank 252, dry cooler 132, evaporative 144 kWh.</p>' +
        '<p><b>Honest caveats:</b> about half the saving is just "stop when full," which the report already allows ("this fixed runtime is a design budget"). Small fan motors lose efficiency at low speed. The air coefficient may fall at low velocity. Measure watts vs airflow on the coupon rig before believing 120 kWh.</p>'
    },
    {
      id: 'water-recharge',
      title: 'Recharge through the water plates with the existing dry cooler: no fan, no air gaps',
      targets: ['fan-electricity', 'tank-comparison', 'cost'],
      hurts: ['novelty', 'hot-nights'],
      status: 'promising',
      effect: 'Electricity 700 → 250 kWh (ties the tank); stack 29% thinner, so roughly 460 m² vs the tank\'s 603 m². But Nevada\'s hot night recovers 0 Wh instead of 29.',
      verdict: 'Turns "loses to the tank" into "beats the tank on space, ties on electricity," but it is now essentially a phase-change storage tank (a commercial category), and the dry cooler\'s 4 K approach makes marginal nights worse.',
      diagram: svg(
        '<rect x="14" y="26" width="128" height="56" rx="7" fill="' + K.exSoft + '" stroke="' + K.ex + '" stroke-width="2"/>' + fan(46, 46, 11, '#6b7480') + fan(78, 46, 11, '#6b7480') + fan(110, 46, 11, '#6b7480') +
        t(78, 98, 'existing dry cooler', { a: 'middle', c: '#6b7480', w: 700 }) + t(78, 112, 'at night: water ≈ air + 4 °C', { a: 'middle', c: K.ink3, size: 11 }) +
        '<path d="M142,60 L196,60 L196,130 L214,130" stroke="' + K.cool + '" stroke-width="6" fill="none" marker-end="url(#ia-c)"/>' +
        '<path d="M214,160 L176,160 L176,82" stroke="' + K.warm + '" stroke-width="5" fill="none" opacity=".7" marker-end="url(#ia-w)"/>' +
        '<rect x="214" y="112" width="100" height="70" rx="7" fill="#fff" stroke="' + K.neu + '" stroke-width="3"/>' +
        [0, 1, 2, 3, 4, 5].map(function (i) { return '<rect x="' + (222 + i * 15) + '" y="120" width="10" height="54" fill="#fff" stroke="#b9a27a"/><rect x="' + (225.5 + i * 15) + '" y="116" width="3" height="62" fill="' + K.cool + '"/>'; }).join('') +
        t(264, 106, 'module, no air side', { a: 'middle', c: K.neu, w: 700 }) +
        t(330, 30, 'stack width', { c: K.ink, w: 700 }) +
        '<rect x="330" y="40" width="80" height="16" rx="3" fill="' + K.ex + '"/>' + t(330, 70, 'today 184 mm', { size: 11 }) +
        '<rect x="330" y="80" width="56.5" height="16" rx="3" fill="' + K.neu + '"/>' + t(330, 110, 'no gaps 130 mm', { size: 11, c: K.neu, w: 700 }) +
        '<text x="236" y="40" font-size="22">☾</text>'),
      calc: '<p>Same plates, but at night cool water from the host\'s dry cooler flows through them instead of air past them. Water-side conductance through 5 mm of frozen wax: <span class="eq">UA = 0.64 / (0.006 + 0.005/0.2) = 20.65 W/K</span>; with the 16.13 W/K branch flow, K = 11.64 W/K, <b>2.1×</b> the air path\'s 5.54. But the water arrives at air + 4 K (the report\'s dry-cooler approach), so <span class="eq">q = 11.64 × (26 − T<sub>air</sub> − 4) − 1</span> Wh per hour [NEW A: 1 W pump heat].</p>' +
        '<table><tr><th>Nevada night</th><th>21</th><th>22</th><th>23</th><th>24</th><th>25</th></tr>' +
        '<tr><td>Air path (report)</td><td>475</td><td>276</td><td>29</td><td>339</td><td>389</td></tr>' +
        '<tr><td>Water path, 4 K approach</td><td>644</td><td>325</td><td><b>0</b></td><td>402</td><td>464</td></tr>' +
        '<tr><td>Water path, 2 K approach</td><td>830</td><td>461</td><td>20</td><td>565</td><td>618</td></tr></table>' +
        '<p>Water beats air only below 18.5 °C air temperature. On the critical hot night the next-day shortfall grows from 71 to 100 Wh. Phoenix: 0 Wh either way.</p>' +
        '<p><b>Electricity</b> (using the report\'s own tank-charging rule, 1.10 × (0.04 fans + 0.01 pump) per kWh rejected): 1.10 × 0.05 × 4,000 + 14.24 + 16.08 = <b>250 kWh</b> geothermal, <b>12.6 kWh</b> data center (was 700 / 36.6).</p>' +
        '<p><b>Space:</b> dropping the nine 8 mm gaps (keeping 2 mm clearance) [NEW A]: 8 × 14 + 9 × 2 = 130 mm vs 184 mm. A field rack goes from ≈2.2 m to ≈1.6 m of cassettes, so ≈460 m² instead of 603 m², with no fans, plenums or filters. A tank on 460 m² would store only ≈3,050 kWh, against our ≈4,000.</p>' +
        '<p><b>Catches:</b> needs spare dry-cooler capacity at night (the plant still runs); novelty drops, since water-charged encapsulated-PCM tanks exist commercially [verify]; and the dust and air-film risks disappear.</p>'
    },
    {
      id: 'host-fans',
      title: 'Let the host\'s dry-cooler fans pull night air through the module',
      targets: ['fan-electricity', 'cost'],
      status: 'ruled-out',
      effect: 'Field-scale electricity saving ≈ 0 kWh per event. It only saves buying dedicated fans (and 1.75 → 0.73 W at desk scale).',
      verdict: 'Ruled out as an electricity fix: fan energy is set by how much air and how much pressure drop, not by whose fan. Combine "less air" (slow-fan idea) with "no air" (water-recharge idea) instead.',
      diagram: svg(
        '<rect x="20" y="70" width="110" height="70" rx="7" fill="#fff" stroke="' + K.neu + '" stroke-width="3"/>' +
        [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (30 + i * 19) + '" y="80" width="11" height="50" fill="#fff" stroke="#b9a27a"/>'; }).join('') +
        t(75, 160, 'our module (+120 Pa)', { a: 'middle', c: K.neu, w: 700 }) +
        '<path d="M8,105 L18,105" stroke="' + K.air + '" stroke-width="4" marker-end="url(#ia-a)"/>' +
        '<path d="M130,105 L196,105" stroke="' + K.air + '" stroke-width="5" fill="none" marker-end="url(#ia-a)"/>' +
        '<rect x="200" y="56" width="150" height="98" rx="8" fill="' + K.exSoft + '" stroke="' + K.ex + '" stroke-width="2"/>' + fan(245, 105, 20, '#6b7480') + fan(305, 105, 20, '#6b7480') +
        t(275, 172, 'existing dry-cooler fans', { a: 'middle', c: '#6b7480', w: 700 }) +
        '<rect x="70" y="10" width="300" height="36" rx="8" fill="#fff" stroke="' + K.ink3 + '"/>' +
        t(220, 33, 'power = airflow × pressure drop ÷ efficiency', { a: 'middle', c: K.ink, w: 700, size: 13 }) +
        t(410, 105, '=', { a: 'end', size: 22, c: K.bad, w: 800 }) + t(410, 128, 'same', { a: 'end', size: 11, c: K.bad, w: 700 })),
      calc: '<p>Air power is set by the module: <span class="eq">1,507,500 m³/h × 120 Pa = 50.3 kW</span> (field bank). The report already assumes 60% fan efficiency, giving 83.75 kW. Large dry-cooler fans run at about 50–65%, so borrowing them still costs about <b>84 kW × 8 h</b>.</p>' +
        '<p>Desk scale is different: the small blower is assumed 25% efficient, so 0.44 W of air power costs 1.75 W; on a 60% host fan it would be 0.73 W. That\'s real, but irrelevant at plant scale.</p>' +
        '<p>Side effects: the module\'s 120 Pa adds to the host fans whenever air passes through it, so dampers must route around it by day. On the plus side, the module\'s exhaust no longer short-circuits back into its own intake.</p>'
    },
    {
      id: 'wet-pad',
      title: 'Evaporative pad on the air inlet, used only on hot nights',
      targets: ['hot-nights'],
      status: 'promising',
      effect: 'Nevada: rescues the Jul 23 hot night (zero shortfalls over the heat wave) for 0.74 L of water. Phoenix: still short every day, at ≈36 L per kWh, 19× an evaporative cooler.',
      verdict: 'Cheap insurance for dry, cool-night sites; useless for Phoenix, whose night wet-bulb (21–23 °C) sits too close to the 26 °C threshold. There, a plain evaporative cooler beats us on water by 19×.',
      diagram: svg(
        '<rect x="20" y="50" width="34" height="100" rx="4" fill="#d8eefc" stroke="#2b84c9" stroke-width="2"/>' +
        [0, 1, 2, 3].map(function (i) { return '<path d="M37,' + (62 + i * 22) + ' c3,5 4,7 4,8 a4,4 0 0 1 -8,0 c0,-1 1,-3 4,-8z" fill="#2b84c9"/>'; }).join('') +
        t(37, 166, 'wet pad', { a: 'middle', c: '#2b84c9', w: 700 }) +
        '<path d="M0,100 L18,100" stroke="' + K.warm + '" stroke-width="4" marker-end="url(#ia-w)"/>' + t(4, 90, '35°', { c: K.warm, w: 700 }) +
        '<path d="M56,100 L96,100" stroke="' + K.air + '" stroke-width="4" marker-end="url(#ia-a)"/>' + t(62, 90, '22°', { c: K.air, w: 700 }) +
        '<rect x="100" y="66" width="60" height="68" rx="6" fill="#fff" stroke="' + K.neu + '" stroke-width="3"/>' + t(130, 150, 'module', { a: 'middle', c: K.neu, w: 700 }) +
        t(190, 30, 'Night wet-bulb vs the 26 °C threshold', { c: K.ink, w: 700 }) +
        '<line x1="240" y1="170" x2="405" y2="170" stroke="#d9dee4"/>' +
        '<rect x="' + (240 + 4 * 4.5) + '" y="62" width="' + (10.3 * 4.5) + '" height="26" rx="4" fill="' + K.air + '" opacity=".75"/>' + t(190, 80, 'Nevada', { w: 700 }) + t(240 + 14.3 * 4.5 + 4, 80, '4–14 °C', { c: K.air, w: 700 }) +
        '<rect x="' + (240 + 20.8 * 4.5) + '" y="104" width="' + (2.4 * 4.5) + '" height="26" rx="4" fill="' + K.warm + '" opacity=".8"/>' + t(190, 122, 'Phoenix', { w: 700 }) + t(240 + 23.2 * 4.5 + 4, 140, '21–23 °C', { c: K.warm, w: 700 }) +
        '<line x1="' + (240 + 26 * 4.5) + '" y1="48" x2="' + (240 + 26 * 4.5) + '" y2="170" stroke="' + K.air + '" stroke-width="2" stroke-dasharray="5 4"/>' + t(240 + 26 * 4.5 + 4, 162, '26 °C', { c: K.air, w: 800 }) +
        t(240, 186, '0 °C', { size: 10, c: K.ink3 }) + t(405, 186, '36 °C', { size: 10, c: K.ink3, a: 'end' })),
      calc: '<p>Wet-bulb temperatures come from July 2023 dew points at the same airports (Iowa Environmental Mesonet, downloaded for this idea; Stull 2011 formula). A pad at 85% effectiveness [NEW A] gives <span class="eq">T<sub>pre</sub> = T − 0.85 (T − T<sub>wb</sub>)</span>, then the report\'s <span class="eq">q = 5.535 (26 − T<sub>pre</sub>) − 2</span>. Water = 1.25 × air mass × 1,005 × (T − T<sub>pre</sub>) / 2.43 MJ/kg (the report\'s 25% blowdown/drift allowance).</p>' +
        '<table><tr><th>Policy</th><th>Mornings (Wh)</th><th>Water, 5 nights</th></tr>' +
        '<tr><td>Nevada, pad only when forecast says dry air can\'t refill</td><td>120/120/<b>120</b>/120/120</td><td><b>0.74 L</b></td></tr>' +
        '<tr><td>Nevada, pad whenever it helps</td><td>120 every day</td><td>3.0 L (5.5 L/kWh)</td></tr>' +
        '<tr><td>Phoenix, pad every night</td><td>84/76/69/91/63</td><td>15.7 L (≈36 L/kWh)</td></tr></table>' +
        '<p>Why Phoenix fails: the pad can only reach about 22–24 °C there, 2–4 K below the threshold, so it recovers 63–91 Wh a night against a 110 Wh need. Most of the evaporated water cools air that leaves the module almost as cold as it came in. An evaporative cooler uses ≈1.9 L/kWh.</p>' +
        '<p>Variant worth testing: wet the fins directly instead of the inlet air. Evaporation then happens where the heat is, and water use drops toward the evaporative cooler\'s, but it brings scale, corrosion on aluminum, and Legionella control.</p>'
    },
    {
      id: 'melt-temp',
      title: 'Pick the wax melt temperature per climate instead of one 28 °C wax',
      targets: ['hot-nights'],
      status: 'ruled-out',
      effect: 'Phoenix: 0 Wh recovered at every melt temperature that still makes 31.8 °C water. Nevada: 30 °C wax shrinks the hot-night shortfall from 71 to 33 Wh, but needs about 15 plates instead of 8.',
      verdict: 'Ruled out as a fix for hot nights: the wax must melt between the night air and the supply temperature, and Phoenix nights (33–37 °C) are warmer than the supply itself. Keep it as a per-site tuning knob.',
      diagram: function () {
        var Y = function (T) { return 185 - (T - 5) * 4.4; };
        return svg(
          '<line x1="70" y1="' + Y(5) + '" x2="70" y2="' + Y(42) + '" stroke="' + K.ink3 + '"/>' +
          [10, 20, 30, 40].map(function (T) { return t(64, Y(T) + 4, T + '°', { a: 'end', size: 11, c: K.ink3 }) + '<line x1="66" y1="' + Y(T) + '" x2="410" y2="' + Y(T) + '" stroke="#eef0f3"/>'; }).join('') +
          '<rect x="90" y="' + Y(22.2) + '" width="80" height="' + (Y(10.6) - Y(22.2)) + '" rx="5" fill="' + K.air + '" opacity=".35"/>' + t(130, Y(10.6) + 14, 'Nevada night lows', { a: 'middle', size: 11, w: 700, c: K.air }) +
          '<rect x="190" y="' + Y(36.7) + '" width="80" height="' + (Y(33.3) - Y(36.7)) + '" rx="5" fill="' + K.warm + '" opacity=".45"/>' + t(230, Y(36.7) - 6, 'Phoenix night lows', { a: 'middle', size: 11, w: 700, c: K.warm }) +
          '<line x1="80" y1="' + Y(31.8) + '" x2="410" y2="' + Y(31.8) + '" stroke="' + K.cool + '" stroke-width="2.5"/>' + t(408, Y(31.8) - 5, 'supply must be ≤ 31.8 °C', { a: 'end', size: 11, w: 700, c: K.cool }) +
          '<rect x="308" y="' + Y(30) + '" width="104" height="' + (Y(24) - Y(30)) + '" rx="5" fill="' + K.wax + '" opacity=".55"/>' + t(360, Y(27) + 4, 'usable melt range', { a: 'middle', size: 11, w: 700, c: '#8a5a00' }) +
          t(360, Y(24) + 14, '≈24–30 °C', { a: 'middle', size: 11, c: '#8a5a00' }) +
          t(215, Y(31.8) + 16, 'warmer than the supply:', { a: 'middle', size: 10.5, c: K.bad, w: 700 }) + t(215, Y(31.8) + 29, 'no wax can work', { a: 'middle', size: 10.5, c: K.bad, w: 700 }) +
          t(14, 20, 'Wax must freeze in night air AND cool water to 31.8 °C', { c: K.ink, w: 700 }));
      },
      calc: '<p>The model links both sides to the melt peak m: the afternoon melting interface is m + 1 °C (29 °C in the report) and the night threshold is m − 2 °C (26 °C). Sweeping m with the same model:</p>' +
        '<table><tr><th>Melt peak</th><th>Plates needed for 100 W (3 kg)</th><th>Nevada heat-wave shortfall</th><th>Phoenix recovered</th></tr>' +
        '<tr><td>26 °C</td><td>6.25</td><td>92 Wh</td><td>0</td></tr>' +
        '<tr><td>27 °C</td><td>7</td><td>82 Wh</td><td>0</td></tr>' +
        '<tr><td>28 °C (report)</td><td>8</td><td>71 Wh</td><td>0</td></tr>' +
        '<tr><td>29 °C</td><td>11 (one-way flow)</td><td>57 Wh</td><td>0</td></tr>' +
        '<tr><td>30 °C</td><td>14.75 (one-way flow)</td><td>33 Wh</td><td>0</td></tr></table>' +
        '<p>Even a "warm-water" customer that accepts 40 °C supply (shift everything +8 K: 36 °C wax, 34 °C threshold) gets Phoenix only 0/7/0/0/0 Wh on these nights. Phoenix also needs cooling about 18 h a day in July, which is far more than a 1 h battery.</p>' +
        '<p>Try it yourself on <a href="#works">Does it work? → Night recharge</a>: the melt slider moves the threshold and re-checks the afternoon.</p>'
    },
    {
      id: 'cool-sites',
      title: 'Sell only where summer nights are reliably cool: the Great Basin and high desert',
      targets: ['hot-nights', 'cost'],
      status: 'promising',
      effect: 'In the 2023–24 summers the battery covered 83–100% of hot afternoons in Reno, Winnemucca, Redmond (Oregon) and Ely, against 1% in Phoenix. Nevada alone has 892 MW of geothermal and ≈0.4–0.7 GW of data centers, with 3.3 GW planned.',
      verdict: 'Fixes reliability, not economics. The market exists, but the report\'s value per event is tiny (≈$2.07 per data-center event against $0.43 M). Pair with the slow-fan and water-recharge ideas, and look for sites where an outage or derate is expensive.',
      diagram: function () {
        var d = [['Ely, NV', 99.5, 'c'], ['Redmond, OR', 99, 'c'], ['Winnemucca, NV', 96, 'c'], ['Reno, NV', 88.5, 'c'], ['Boise, ID', 71.5, 'm'], ['Salt Lake City', 54, 'm'], ['Phoenix, AZ', 1, 'h']];
        return svg(t(12, 18, '% of hot afternoons fully covered, June–Sept 2023 & 2024 average', { c: K.ink, w: 700, size: 12 }) +
          d.map(function (r, i) {
            var y = 30 + i * 23, w = r[1] * 2.6, col = r[2] === 'c' ? K.air : r[2] === 'm' ? '#e3a008' : K.warm;
            return t(112, y + 13, r[0], { a: 'end', size: 11.5, w: 600 }) + '<rect x="118" y="' + y + '" width="' + Math.max(2, w) + '" height="16" rx="3" fill="' + col + '"/>' + t(122 + w, y + 13, Math.round(r[1]) + '%', { size: 11.5, w: 800, c: col });
          }).join(''));
      },
      calc: '<p>Same desk model, run over every day from June 1 to September 29 of 2023 and 2024 with hourly airport data (Iowa Environmental Mesonet) [NEW A: method]. A "hot afternoon" is any hour from 12:00 to 20:00 above 27.8 °C, when a dry cooler with the report\'s 4 K approach can\'t make 31.8 °C water. The battery serves 110 Wh on those afternoons only and recharges every night with the report\'s formula.</p>' +
        '<table><tr><th>Station</th><th>Nights recovering ≥110 Wh</th><th>Hot afternoons fully served</th></tr>' +
        '<tr><td>Ely, NV</td><td>88% / 99%</td><td>100% / 99%</td></tr>' +
        '<tr><td>Redmond, OR (near Prineville data centers)</td><td>99% / 99%</td><td>99% / 99%</td></tr>' +
        '<tr><td>Winnemucca, NV</td><td>91% / 89%</td><td>97% / 95%</td></tr>' +
        '<tr><td>Reno, NV (data-center hub)</td><td>96% / 84%</td><td>94% / 83%</td></tr>' +
        '<tr><td>Boise, ID</td><td>83% / 71%</td><td>78% / 65%</td></tr>' +
        '<tr><td>Salt Lake City, UT</td><td>69% / 57%</td><td>60% / 48%</td></tr>' +
        '<tr><td>Phoenix, AZ</td><td>0% / 0%</td><td>1% / 1%</td></tr></table>' +
        '<p><b>Market anchors:</b> Nevada geothermal 892 MWe nameplate in 32 plants, mostly binary (NREL/NLR 2025 U.S. Geothermal Market Report, data to June 2024); new Nevada projects such as Pearl (60 MW) are air-cooled binary. Nevada data centers: ≈362 MW inventory (JLL year-end 2024) to ≈713 MW operating (DRI 2025), with 3.3 GW planned, mostly around Reno.</p>' +
        '<p><b>What this doesn\'t show:</b> a desk-unit 1 h duty is a screening proxy, real heat waves need several hours, and cool-night sites are exactly where a dry cooler already works most of the time, so the battery\'s value is concentrated in a few hours per year.</p>'
    }
  ];
})();
