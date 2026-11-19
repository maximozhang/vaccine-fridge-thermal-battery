/* Screen 5 — Versus the alternatives (all numbers from the report's "Net benefit" table). */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s, h = U.h;
  var site = 'geo', overlay = false;
  var I = site === 'geo' ? 0 : 1;

  var ALTS = [
    { id: 'pcm', name: 'Our wax battery', elec: [700, 36.6], water: [0, 0], foot: [603, 31.5], hot: false, us: true,
      hotTxt: 'No. A full reset needs nights below about 20 °C. Phoenix recovered 0 Wh on all 5 heat-wave nights; Nevada missed 1 of 5.',
      elecTxt: ['83.75 kW fans × 8 h + 3.56 kW pump × 4 h + 16.08 controls', '4.375 kW fans × 8 h + 0.356 kW pump × 2 h + 0.84 controls'] },
    { id: 'tank', name: 'Water tank, same plot', elec: [252, 12.6], water: [0, 0], foot: [603, 31.5], hot: false,
      hotTxt: 'No. It needs night air cool enough to make a 24 °C cold layer, the same weakness as ours.',
      elecTxt: ['1.10 × (0.04 cooler fans + 0.01 pump) × 4,000 + day pump + controls', 'same rule × 200 kWh'], footTxt: 'same plot; stores 3,999 / 209 kWh' },
    { id: 'dry', name: 'Bigger dry cooler', elec: [132, 6.64], water: [0, 0], foot: null, hot: false,
      hotTxt: 'Not on a hot afternoon. It needs air at or below 27.8 °C to make 31.8 °C water, and adding area can\'t beat the air temperature.',
      elecTxt: ['0.029 kWh per kWh of heat + controls', 'same'] },
    { id: 'evap', name: 'Evaporative cooler', elec: [144, 7.24], water: [7500, 375], foot: null, hot: true,
      hotTxt: 'Yes, if the wet-bulb temperature plus approach still allows 31.8 °C and water use is permitted.',
      elecTxt: ['0.032 kWh per kWh of heat + controls', 'same'] },
    { id: 'chiller', name: 'Chiller', elec: [1144, 57.2], water: [0, 0], foot: null, hot: true,
      hotTxt: 'Yes, if rated for the design air temperature. Works through warm nights.',
      elecTxt: ['(1/4 compressor + 0.032 fans & pumps) × heat + controls', 'same'] }
  ];
  var BEST_IDEA = [120, 6.3]; // adaptive slow fan, ideas.js "slow-fan"

  function icon(id, x, y, col) {
    var g = s('g', { transform: 'translate(' + x + ',' + y + ')' });
    if (id === 'pcm') { g.appendChild(s('rect', { x: -14, y: -11, width: 28, height: 22, rx: 3, fill: C.neuSoft, stroke: C.neu, 'stroke-width': 2 })); for (var i = 0; i < 4; i++) g.appendChild(s('rect', { x: -10 + i * 6, y: -7, width: 3.5, height: 14, fill: i % 2 ? '#fff' : C.wax })); }
    if (id === 'tank') { g.appendChild(s('path', { d: 'M-11,-9 a11,4 0 0 0 22,0 v18 a11,4 0 0 1 -22,0 z', fill: '#e3ecfc', stroke: col, 'stroke-width': 2 })); g.appendChild(s('ellipse', { cx: 0, cy: -9, rx: 11, ry: 4, fill: '#fff', stroke: col, 'stroke-width': 2 })); }
    if (id === 'dry') { g.appendChild(s('rect', { x: -14, y: -9, width: 28, height: 18, rx: 3, fill: C.exSoft, stroke: col, 'stroke-width': 2 })); g.appendChild(s('circle', { cx: -6, cy: 0, r: 4.5, fill: 'none', stroke: col, 'stroke-width': 1.6 })); g.appendChild(s('circle', { cx: 6, cy: 0, r: 4.5, fill: 'none', stroke: col, 'stroke-width': 1.6 })); }
    if (id === 'evap') { g.appendChild(s('path', { d: 'M0,-12 C6,-3 9,2 9,5 a9,9 0 0 1 -18,0 C-9,2 -6,-3 0,-12z', fill: '#d8eefc', stroke: '#2b84c9', 'stroke-width': 2 })); }
    if (id === 'chiller') { g.appendChild(s('rect', { x: -13, y: -11, width: 26, height: 22, rx: 3, fill: C.exSoft, stroke: col, 'stroke-width': 2 })); g.appendChild(s('path', { d: 'M-3,-7 L4,-1 L-2,0 L4,7', fill: 'none', stroke: '#e3a008', 'stroke-width': 2.4 })); }
    return g;
  }

  function barChart(title, sub, key, unit, fmtv, opts) {
    opts = opts || {};
    var W = 640, rowH = 46, H = 30 + ALTS.length * rowH + 10, lw = 190;
    var svg = U.svgRoot(W, H);
    var vals = ALTS.map(function (a) { return a[key] ? a[key][I] : null; });
    var max = Math.max.apply(null, vals.filter(function (v) { return v !== null; }).concat(opts.extra ? [opts.extra] : [])) || 1;
    ALTS.forEach(function (a, i) {
      var y = 24 + i * rowH, v = vals[i];
      if (a.us) svg.appendChild(s('rect', { x: 0, y: y - 6, width: W, height: rowH - 4, rx: 6, fill: C.neuSoft, opacity: 0.6 }));
      svg.appendChild(icon(a.id, 18, y + 15, a.us ? C.neu : C.exDark));
      svg.appendChild(s('text', { x: 40, y: y + 20, 'font-size': 14, 'font-weight': a.us ? 800 : 600, fill: a.us ? C.neu : C.ink }, a.name));
      var bx = lw, bwMax = W - lw - 110;
      if (v === null) {
        svg.appendChild(s('rect', { x: bx, y: y + 4, width: bwMax * 0.5, height: 22, rx: 4, fill: 'url(#hatch)', stroke: C.line }));
        svg.appendChild(s('text', { x: bx + bwMax * 0.5 + 8, y: y + 20, 'font-size': 12.5, fill: C.ink3 }, 'not sized in the report'));
        return;
      }
      var bw = Math.max(v > 0 ? 3 : 0, v / max * bwMax);
      svg.appendChild(s('rect', { x: bx, y: y + 4, width: bw, height: 22, rx: 4, fill: a.us ? C.neu : (opts.color ? opts.color(a) : C.ex) }));
      if (v === 0) svg.appendChild(s('text', { x: bx + 2, y: y + 20, 'font-size': 13, 'font-weight': 700, fill: C.good }, '0 ' + unit));
      else svg.appendChild(s('text', { x: bx + bw + 8, y: y + 20, 'font-size': 13.5, 'font-weight': 750, fill: a.us ? C.neu : C.ink }, fmtv(v) + ' ' + unit));
      if (a.us && opts.extra && overlay) {
        var ew = opts.extra / max * bwMax;
        svg.appendChild(s('rect', { x: bx, y: y + 28, width: ew, height: 8, rx: 3, fill: C.good }));
        svg.appendChild(s('text', { x: bx + ew + 6, y: y + 36, 'font-size': 11.5, 'font-weight': 700, fill: C.good }, 'with slow-fan idea ≈ ' + fmtv(opts.extra)));
      }
    });
    var defs = s('defs', null, s('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, s('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: '#cfd4da', 'stroke-width': 2 })));
    svg.insertBefore(defs, svg.firstChild);
    return h('div', { class: 'panel' }, h('h3', null, title), h('div', { class: 'sub' }, sub), h('div', { class: 'chart' }, svg));
  }

  function hotPanel() {
    var rows = ALTS.map(function (a) {
      return '<div style="display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start;padding:8px 6px;border-radius:8px;' + (a.us ? 'background:' + C.neuSoft : '') + '">' +
        '<div style="font-size:24px;font-weight:900;color:' + (a.hot ? C.good : C.bad) + ';text-align:center">' + (a.hot ? '✓' : '✗') + '</div>' +
        '<div><b style="color:' + (a.us ? C.neu : C.ink) + '">' + a.name + '</b><div class="small-note" style="color:' + C.ink2 + '">' + a.hotTxt + '</div></div></div>';
    }).join('');
    return h('div', { class: 'panel' }, h('h3', null, 'Does it still work in a heat wave with hot nights?'), h('div', { class: 'sub' }, 'Hot afternoon after a night that stayed above about 26 °C, like all five Phoenix nights.'), h('div', { html: rows }));
  }

  function scorecard() {
    var vs = ALTS.slice(1);
    var pcm = ALTS[0];
    function cell(kind, txt) { return '<td class="cell-' + kind + '">' + txt + '</td>'; }
    var rows = vs.map(function (a) {
      var e = pcm.elec[I], ea = a.elec[I];
      var elec = e < ea ? cell('win', 'WIN · ' + U.fmt(ea - e, I ? 1 : 0) + ' kWh less') : cell('lose', 'LOSE · ' + U.fmt(e / ea, 1) + '× more');
      var water = a.water[I] > 0 ? cell('win', 'WIN · saves ' + a.water[I].toLocaleString() + ' L') : cell('mid', 'tie · none');
      var foot = a.foot ? cell('mid', 'tie · same plot, about the same energy') : '<td class="small-note">not sized</td>';
      var hot = a.id === 'dry' ? cell('win', 'WIN · only after a cool night') : (a.hot ? cell('lose', 'LOSE') : cell('mid', 'tie · both fail'));
      return '<tr><td><b>vs ' + a.name + '</b></td>' + elec + water + foot + hot + '</tr>';
    }).join('');
    return h('div', { class: 'panel scorecard', html: '<h3 style="margin-bottom:6px">Scorecard: our battery against each alternative (' + (site === 'geo' ? 'geothermal' : 'data center') + ')</h3>' +
      '<table class="score"><thead><tr><th></th><th>Electricity per event</th><th>Water per event</th><th>Footprint</th><th>Heat wave, hot nights</th></tr></thead><tbody>' + rows + '</tbody></table>' });
  }

  function winLose() {
    var geo = site === 'geo';
    return h('div', { class: 'winlose' },
      h('div', { class: 'panel', style: 'border-top:4px solid ' + C.good, html: '<h3 style="color:' + C.good + '">Where we win</h3><ul>' +
        '<li><b>Water:</b> zero, versus ' + (geo ? '7,500' : '375') + ' L per event for an evaporative cooler.</li>' +
        '<li><b>Against a chiller:</b> ' + (geo ? '444' : '20.7') + ' kWh less electricity per event.</li>' +
        '<li><b>Against a dry cooler:</b> we cover a hot afternoon it can\'t, <i>if</i> the night before was cool.</li></ul>' }),
      h('div', { class: 'panel', style: 'border-top:4px solid ' + C.bad, html: '<h3 style="color:' + C.bad + '">Where we lose</h3><ul>' +
        '<li><b>Electricity:</b> 2.8× the tank, 5.3× a bigger dry cooler, 4.9× evaporative. The fans are ' + (geo ? '670 of the 700' : '35 of the 36.6') + ' kWh.</li>' +
        '<li><b>Footprint:</b> no advantage. A tank on the same ' + (geo ? '603' : '31.5') + ' m² stores about the same energy.</li>' +
        '<li><b>Hot nights:</b> fail like the tank, while chillers and evaporative coolers keep working.</li>' +
        '<li><b>Money:</b> ' + (geo ? 'center cost $8.26 M; it pays only if colder condenser water lifts turbine output by ≥ 0.175 kWh per kWh of heat diverted.' : 'center cost $0.431 M against ≈ $2.07 saved per event.') + '</li></ul>' }));
  }

  function render() {
    I = site === 'geo' ? 0 : 1;
    var body = document.getElementById('alts-body'); body.innerHTML = '';
    var ctl = h('label', { class: 'switch', style: 'margin-bottom:10px' }, h('input', { type: 'checkbox', id: 'alts-overlay' }), 'Overlay our strongest idea (slow, variable-speed fan, model estimate; see Ideas)');
    ctl.querySelector('input').checked = overlay;
    ctl.querySelector('input').addEventListener('change', function (e) { overlay = e.target.checked; render(); });
    body.appendChild(ctl);
    var grid = h('div', { class: 'alts-grid' });
    grid.appendChild(barChart('Electricity per cooling event', site === 'geo' ? '1 MW of heat for 4 h = 4,000 kWh of heat' : '100 kW of heat for 2 h = 200 kWh of heat', 'elec', 'kWh', function (v) { return v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1); }, { extra: BEST_IDEA[I] }));
    grid.appendChild(barChart('Water used per event', 'Evaporation + 25% blowdown and drift', 'water', 'L', function (v) { return v.toLocaleString(); }, { color: function (a) { return a.id === 'evap' ? '#2b84c9' : C.ex; } }));
    grid.appendChild(barChart('Footprint', 'Report sizes only the battery and the same-plot tank', 'foot', 'm²', function (v) { return v.toLocaleString(); }));
    grid.appendChild(hotPanel());
    body.appendChild(grid);
    body.appendChild(scorecard());
    body.appendChild(winLose());
    body.appendChild(h('p', { class: 'small-note', style: 'margin-top:10px' }, 'All values are the report\'s screening estimates [assumptions + calculations], not vendor quotes. Every option shares the same 24 h controls allowance (5 W per rack-equivalent).'));
  }

  Screens.alts = { init: function () { U.seg('alts-site', function (v) { site = v; render(); }); render(); } };
})();
