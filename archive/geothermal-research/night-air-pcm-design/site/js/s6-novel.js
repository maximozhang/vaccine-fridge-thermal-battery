/* Screen 6 — What's actually new: prior-art map from section 1 of the report. */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s, h = U.h;

  var SOURCES = [
    { id: 'iea', name: 'International Energy Agency (IEA) Energy Storage report §3.3.8', short: 'IEA §3.3.8', note: 'The closest match: an outdoor fan and louvers charge layers of phase-change material at night; warmer return water melts it by day.' },
    { id: 'plus', name: 'PlusICE FlatICE / TubeICE (commercial)', short: 'PlusICE', note: 'Commercial encapsulated phase-change media in fan-driven air banks. Some installations freeze them with cool outdoor air.' },
    { id: 'proto', name: 'Air–PCM exchanger prototypes (research)', short: 'Air–PCM prototypes', note: 'Measured air-side charging and discharging of full-size exchangers. Plate spacing and fan demand matter.' },
    { id: 'flat', name: 'Flat-plate latent storage research', short: 'Flat-plate research', note: 'Metal plates carry heat between a fluid and melting/freezing material. A plate alone doesn\'t guarantee all the wax takes part.' },
    { id: 'uc', name: 'Univ. of Cincinnati / U.S. Department of Energy project FE0031979', short: 'UC / DOE', note: 'Phase-change storage feeding a precooler at the air inlet of a power-plant condenser.' }
  ];
  // y = described in the report's summary of that source, d = a different version, '' = not described in the report's one-line summary
  var FEATURES = [
    { f: 'Night outdoor air freezes the phase-change material', iea: 'y', plus: 'y', proto: 'y', flat: '', uc: 'd', ours: 'y', note: 'UC: storage precools condenser inlet air rather than being charged by a fan bank (per summary).' },
    { f: 'Daytime water melts it (discharges into a water loop)', iea: 'y', plus: '', proto: '', flat: 'y', uc: '', ours: 'y' },
    { f: 'Fan + louvers/dampers on the air side', iea: 'y', plus: 'y', proto: 'y', flat: '', uc: '', ours: 'y' },
    { f: 'Flat metal plates between water and wax', iea: '', plus: '', proto: '', flat: 'y', uc: '', ours: 'y' },
    { f: 'Air on one face, water on the other face of the same plate', iea: '', plus: '', proto: '', flat: 'd', uc: '', ours: 'n', newf: true, note: 'The report lists this as the difference from flat-plate research.' },
    { f: 'Thin removable pouches, separate from the water pressure wall', iea: '', plus: 'd', proto: '', flat: '', uc: '', ours: 'n', newf: true, note: 'PlusICE uses encapsulated media, but in air banks, not against a pressurized water plate.' },
    { f: 'Water direction flips every 10 min to melt the wax evenly', iea: '', plus: '', proto: '', flat: '', uc: '', ours: 'n', newf: true, note: 'Flow reversal is a known heat-exchanger trick in general; it\'s new only in this combination.' },
    { f: 'Warmer (~28 °C) working temperature for industrial water loops', iea: 'd', plus: '', proto: '', flat: '', uc: '', ours: 'n', newf: true, note: 'The report says "we test a warmer working temperature" than the IEA design.' },
    { f: 'Power-plant condenser application', iea: '', plus: '', proto: '', flat: '', uc: 'y', ours: 'y', note: 'UC/DOE already targets power-plant condensers.' },
    { f: 'Pass/fail test against an equal-volume water tank', iea: '', plus: '', proto: '', flat: '', uc: '', ours: 'n', newf: true, note: 'A test method, not a product feature. It can\'t be patented as "novelty".' }
  ];

  function dot(v, isOurs) {
    if (isOurs) return v === 'n' ? '<span class="dot ours" title="our refinement"></span>' : '<span class="dot yes" style="background:' + C.neu + ';opacity:.45" title="ours, but already in prior art"></span>';
    if (v === 'y') return '<span class="dot yes" title="described"></span>';
    if (v === 'd') return '<span class="dot diff" title="a different version"></span>';
    return '<span class="dot no" title="not described in the report\'s summary"></span>';
  }

  function miniDiagram(ours) {
    var W = 460, H = 250, svg = U.svgRoot(W, H, { role: 'img', 'aria-label': ours ? 'Our design' : 'IEA design' });
    var arrow = U.markers(svg, [C.air, C.warm, C.cool, C.neu]);
    var col = ours ? C.neu : C.exDark, fill = ours ? C.neuSoft : C.exSoft;
    svg.appendChild(s('text', { x: 14, y: 22, 'font-size': 15, 'font-weight': 800, fill: col }, ours ? 'Ours' : 'Prior art: IEA §3.3.8'));
    svg.appendChild(s('rect', { x: 120, y: 50, width: 220, height: 150, rx: 10, fill: fill, stroke: col, 'stroke-width': 2.5 }));
    for (var i = 0; i < 6; i++) {
      var x = 138 + i * 33;
      svg.appendChild(s('rect', { x: x, y: 66, width: 18, height: 118, rx: ours ? 4 : 1, fill: '#fff', stroke: '#b9a27a' }));
      if (ours) svg.appendChild(s('rect', { x: x + 7.5, y: 60, width: 3, height: 130, fill: C.cool }));
    }
    // air (night)
    svg.appendChild(s('path', { d: 'M24,92 L112,92', stroke: C.air, 'stroke-width': 4, 'marker-end': arrow(C.air) }));
    svg.appendChild(s('text', { x: 24, y: 84, 'font-size': 12, 'font-weight': 700, fill: C.air }, 'night air'));
    svg.appendChild(U.fanIcon(372, 92, 14, C.air, false));
    svg.appendChild(s('path', { d: 'M388,92 L440,92', stroke: C.air, 'stroke-width': 4, 'marker-end': arrow(C.air) }));
    // water (day)
    svg.appendChild(s('path', { d: 'M24,168 L112,168', stroke: C.warm, 'stroke-width': 5, 'marker-end': arrow(C.warm) }));
    svg.appendChild(s('text', { x: 24, y: 160, 'font-size': 12, 'font-weight': 700, fill: C.warm }, 'warm water'));
    svg.appendChild(s('path', { d: 'M348,168 L440,168', stroke: C.cool, 'stroke-width': 5, 'marker-end': arrow(C.cool) }));
    svg.appendChild(s('text', { x: 440, y: 160, 'font-size': 12, 'font-weight': 700, fill: C.cool, 'text-anchor': 'end' }, 'cooled'));
    svg.appendChild(s('text', { x: 230, y: 222, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.ink2 }, ours ? 'same loop, plus four refinements' : 'fan + louvers freeze PCM layers at night; return water melts them by day'));
    if (ours) {
      [[150, 56, '1'], [300, 196, '2'], [230, 44, '3'], [100, 210, '4']].forEach(function (b) {
        svg.appendChild(s('circle', { cx: b[0], cy: b[1], r: 11, fill: C.neu }));
        svg.appendChild(s('text', { x: b[0], y: b[1] + 4.5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: '#fff' }, b[2]));
      });
      svg.appendChild(s('path', { d: 'M300,186 q20,-14 0,-28', stroke: C.neu, 'stroke-width': 2, fill: 'none', 'marker-end': arrow(C.neu) }));
    }
    return svg;
  }

  function render() {
    var body = document.getElementById('novel-body'); body.innerHTML = '';
    var top = h('div', { class: 'novel-grid' });
    var left = h('div', { class: 'panel' });
    var pair = h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:10px' }, h('div', { class: 'diagram' }, miniDiagram(false)), h('div', { class: 'diagram' }, miniDiagram(true)));
    left.appendChild(pair);
    left.appendChild(h('div', { class: 'callout', html: '<b>Honest read:</b> the core architecture (night air freezes wax, day water melts it) is in the IEA report. Section 1 of our report says so, and it doesn\'t claim patentability. Don\'t pitch "a new kind of cooling battery." Pitch the refinements and the evidence.' }));
    top.appendChild(left);
    var right = h('div', { class: 'panel', html:
      '<h3 style="margin-bottom:8px">Our four refinements</h3>' +
      ['Thin, removable wax pouches kept <b>separate from the water pressure wall</b>, with off-face expansion room',
       'Water direction <b>flips every 10 min</b>, so the inlet end doesn\'t melt out first (the model goes 91.4 W → 100 W)',
       'A <b>warmer ~28 °C</b> working point aimed at industrial water loops: geothermal auxiliary condensers and data-center facility water',
       'A built-in <b>same-volume water-tank comparison</b> as the pass/fail test (a method, not a feature)'].map(function (t, i) {
        return '<div style="display:grid;grid-template-columns:30px 1fr;gap:10px;margin:8px 0"><div style="width:26px;height:26px;border-radius:50%;background:' + C.neu + ';color:#fff;font-weight:800;display:grid;place-items:center">' + (i + 1) + '</div><div>' + t + '</div></div>';
      }).join('') +
      '<div class="small-note" style="margin-top:10px">Novelty strength (our judgment): 1 and 2 are the most defensible as a <i>combination</i>; 3 is an application choice; 4 is not protectable. See the Ideas board for how the "water-side recharge" idea would make novelty <i>weaker</i>.</div>' });
    top.appendChild(right);
    body.appendChild(top);

    var head = '<tr><th>Feature</th>' + SOURCES.map(function (src) { return '<th title="' + src.name + '">' + src.short + '</th>'; }).join('') + '<th class="ours" style="color:' + C.neu + '">Ours</th></tr>';
    var rows = FEATURES.map(function (f) {
      return '<tr' + (f.newf ? ' style="background:#faf6fe"' : '') + '><td><b>' + f.f + '</b>' + (f.note ? '<div class="small-note">' + f.note + '</div>' : '') + '</td>' +
        SOURCES.map(function (src) { return '<td>' + dot(f[src.id]) + '</td>'; }).join('') + '<td class="ours">' + dot(f.ours, true) + '</td></tr>';
    }).join('');
    var mat = h('div', { class: 'panel', html: '<h3 style="margin-bottom:4px">Feature map: closest existing work vs ours</h3>' +
      '<div class="legend-inline"><span><i class="dot yes"></i> described in the report\'s summary</span><span><i class="dot diff"></i> a different version</span><span><i class="dot no"></i> not mentioned in the summary (not proof it\'s absent)</span><span><i class="dot ours"></i> our refinement</span><span><i class="dot yes" style="background:' + C.neu + ';opacity:.45"></i> ours, but already prior art</span></div>' +
      '<div style="overflow-x:auto"><table class="matrix"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="small-note" style="margin-top:8px">Built only from section 1 of the report. An empty circle means the report\'s one-line summary doesn\'t mention the feature, not that the source lacks it. Read the originals before claiming anything.</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-top:12px">' + SOURCES.map(function (src) { return '<div class="note gray"><b>' + src.name + '</b><br>' + src.note + '</div>'; }).join('') + '</div>' });
    body.appendChild(mat);
  }

  Screens.novel = { init: render };
})();
