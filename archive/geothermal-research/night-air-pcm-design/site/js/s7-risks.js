/* Screen 7 — Risks: the twelve failure modes from section 5, colored by status. */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s;
  var filter = 'all';

  // status: mit = mitigable, pot = potential dealbreaker, deal = dealbreaker. 'report' = the report's exact status text.
  var RISKS = [
    { t: 'Wax leaks or melting expansion balloons a cassette', st: 'mit', icon: 'balloon', fix: 'Separate flexible expansion pocket + welded pouch + catch pan; heat-cycle a filled coupon while weighing it.', report: 'Mitigable; no production seal qualified.' },
    { t: 'Water gets into the wax, or contaminated water reaches equipment', st: 'mit', icon: 'drop', fix: 'Two independent walls with visible drainage between them; pressure-test plates before filling wax.', report: 'Mitigable; double breach remains a risk.' },
    { t: 'Water freezes in a plate or header', st: 'deal', icon: 'snow', fix: 'Shut outdoor air at frost warning; sloped, drainable passages or host-approved glycol.', report: 'Dealbreaker for an outdoor water-filled installation without verified freeze protection.' },
    { t: 'Dust, pollen or ice blocks the 8 mm air gaps', st: 'mit', icon: 'dust', fix: 'Pull-out filter, pressure taps and removable fin panels; test recharge with a fully loaded filter.', report: 'Mitigable; dusty sites can lose the energy case.' },
    { t: 'Salt alternative supercools, separates or dries out', st: 'pot', icon: 'crystal', fix: 'Use paraffin (the reference material); cycle full-size salt samples at the slowest real night cooling rate.', report: 'Potential dealbreaker for salt; paraffin is the reference material.' },
    { t: 'Paraffin burns or leaks onto hot equipment', st: 'pot', icon: 'flame', fix: 'Metal fire compartments, separation from ignition sources, secondary containment and assembly fire tests.', report: 'Potential dealbreaker at the industrial paraffin inventory.' },
    { t: 'Capacity fades, laminate cracks or seals creep over years', st: 'mit', icon: 'cycle', fix: 'Keep witness samples; qualify for 1,000 then 3,000 full cycles with destructive inspection.', report: 'Mitigable in principle; lifetime unverified.' },
    { t: 'Air film, poor contact or uneven water flow between plates', st: 'pot', icon: 'gap', fix: 'Spring-loaded faces, balanced and bleedable headers, flow reversal; measure the worst plate. Add area before adding wax depth.', report: 'Primary day-side performance risk.', mapNote: 'Mapped to "potential dealbreaker": the model\'s thickness margin is only 4.87 vs 4.93 mm.' },
    { t: 'Fan re-breathes its own warm exhaust, or the reversing valve sticks', st: 'mit', icon: 'loop', fix: 'Separate intake and exhaust outdoors; test a rack in real wind; check commanded vs actual valve position.', report: 'Mitigable; verify on a full rack.' },
    { t: 'Night too hot to recharge; backup cooling erases the savings', st: 'deal', icon: 'moon', fix: 'Forecast inventory and keep normal cooling, but it can\'t make Phoenix-type nights work. Choose cool-night sites.', report: 'Dealbreaker for dependable Phoenix dry recharge under the tested event.' },
    { t: 'Sensor says "full" while the center is still liquid', st: 'mit', icon: 'gauge', fix: 'Track flow × temperature difference plus several core probes; confirm with next-day discharge.', report: 'Mitigable.' },
    { t: 'Extra heat exchanger or pump wipes out the customer\'s benefit', st: 'deal', icon: 'coin', fix: 'Verify pressure limits, temperature margins and net export / avoided compressor power in the field; price it all.', report: 'Commercial dealbreaker when an incumbent beats lifecycle cost.', mapNote: 'Conditional: a dealbreaker wherever simpler equipment wins on lifecycle cost, which section 4 suggests is most cases.' }
  ];
  var LABEL = { mit: 'Mitigable', pot: 'Potential dealbreaker', deal: 'Dealbreaker' };
  var COL = { mit: C.good, pot: C.warn, deal: C.bad };

  function icon(kind, col) {
    var svg = U.svgRoot(52, 52), g = s('g', { fill: 'none', stroke: col, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.appendChild(s('circle', { cx: 26, cy: 26, r: 24, fill: '#fff', stroke: col, 'stroke-width': 1.5, opacity: 0.9 }));
    var P = function (d, extra) { g.appendChild(s('path', Object.assign({ d: d }, extra || {}))); };
    switch (kind) {
      case 'balloon': P('M14,30 h24 v8 h-24 z', { fill: '#fff3d8' }); P('M18,30 c0,-14 16,-14 16,0', { fill: '#f2a51655' }); break;
      case 'drop': P('M26,12 C32,22 35,26 35,30 a9,9 0 0 1 -18,0 C17,26 20,22 26,12z', { fill: '#dbe7fb' }); break;
      case 'snow': for (var i = 0; i < 3; i++) P('M26,14 L26,38', { transform: 'rotate(' + i * 60 + ' 26 26)' }); P('M22,16 l4,3 l4,-3 M22,36 l4,-3 l4,3'); break;
      case 'dust': [[18, 20], [30, 18], [24, 28], [34, 30], [18, 34], [28, 36]].forEach(function (p) { g.appendChild(s('circle', { cx: p[0], cy: p[1], r: 2.4, fill: col })); }); break;
      case 'crystal': P('M26,12 L36,24 L26,40 L16,24 Z'); P('M16,24 L36,24'); break;
      case 'flame': P('M26,40 c-8,0 -11,-6 -9,-12 c2,-5 6,-6 5,-14 c6,4 11,10 11,17 c0,3 -1,5 -2,6 c2,-4 0,-7 -2,-8 c0,4 -2,5 -3,6', { fill: '#fde2c4' }); break;
      case 'cycle': P('M17,22 a10,10 0 0 1 18,-2 M35,30 a10,10 0 0 1 -18,2'); P('M35,14 v6 h-6 M17,38 v-6 h6'); break;
      case 'gap': P('M14,16 v20 M24,16 v20', { 'stroke-width': 4 }); P('M30,16 v20', { 'stroke-dasharray': '2 3' }); P('M38,16 v20', { 'stroke-width': 4 }); break;
      case 'loop': P('M14,30 h14 a6,6 0 0 0 0,-12 h-4'); P('M24,14 l-4,4 l4,4'); break;
      case 'moon': P('M30,14 a12,12 0 1 0 8,18 a10,10 0 0 1 -8,-18z', { fill: '#fde3e3' }); break;
      case 'gauge': P('M14,34 a12,12 0 0 1 24,0'); P('M26,34 L33,24'); break;
      case 'coin': g.appendChild(s('circle', { cx: 26, cy: 26, r: 11 })); P('M26,19 v14 M22,22 h6 a2.5,2.5 0 0 1 0,5 h-4 a2.5,2.5 0 0 0 0,5 h6'); break;
    }
    svg.appendChild(g);
    return svg;
  }

  function render() {
    var grid = document.getElementById('risk-grid'); grid.innerHTML = '';
    var counts = { mit: 0, pot: 0, deal: 0 }; RISKS.forEach(function (r) { counts[r.st]++; });
    var sum = document.querySelector('.risk-summary');
    if (!sum) {
      sum = document.createElement('div'); sum.className = 'risk-summary';
      grid.parentNode.insertBefore(sum, grid);
    }
    sum.innerHTML = ['mit', 'pot', 'deal'].map(function (k) { return '<span class="pill" style="background:' + COL[k] + '18;color:' + COL[k] + '">' + counts[k] + ' ' + LABEL[k].toLowerCase() + '</span>'; }).join('') +
      '<span class="small-note" style="align-self:center">Status as of this design stage. "Mitigable" means a proposed fix still has to pass a named test.</span>';
    RISKS.forEach(function (r) {
      if (filter !== 'all' && r.st !== filter) return;
      var card = document.createElement('div'); card.className = 'risk ' + r.st;
      var ic = document.createElement('div'); ic.className = 'icon'; ic.appendChild(icon(r.icon, COL[r.st]));
      card.appendChild(ic);
      card.insertAdjacentHTML('beforeend', '<div class="status">' + LABEL[r.st] + '</div><h3>' + r.t + '</h3><div class="fix"><b>Fix:</b> ' + r.fix + '</div>' +
        '<div class="detail">Report status: "' + r.report + '"' + (r.mapNote ? '<br>' + r.mapNote : '') + '</div>');
      grid.appendChild(card);
    });
  }

  Screens.risks = { init: function () { U.seg('risk-filter', function (v) { filter = v; render(); }); render(); } };
})();
