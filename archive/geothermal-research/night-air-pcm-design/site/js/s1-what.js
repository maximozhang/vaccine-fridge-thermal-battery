/* Screen 1 — What are we adding? Side-by-side system diagrams. */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s, h = U.h;
  var state = { site: 'geo', mode: 'day' };
  var LUKE = '#e58a8a'; // water that's still too warm for the plant (dry cooler on a hot afternoon)

  function pipe(g, pts, color, opt) {
    opt = opt || {};
    var d = pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
    var active = opt.active !== false;
    var grp = s('g');
    grp.appendChild(s('polyline', { points: d, fill: 'none', stroke: active ? color : '#d3d7dc', 'stroke-width': opt.w || 8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    if (active) grp.appendChild(s('polyline', { points: d, fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-linejoin': 'round', class: 'flow' + (opt.slow ? ' slow' : ''), opacity: 0.85 }));
    g.appendChild(grp);
    return grp;
  }
  function box(g, x, y, w, hh, kind, title, sub, extra) {
    var isNew = kind === 'new';
    g.appendChild(s('rect', { x: x, y: y, width: w, height: hh, rx: 8, fill: isNew ? C.neuSoft : C.exSoft, stroke: isNew ? C.neu : C.ex, 'stroke-width': isNew ? 3 : 2 }));
    g.appendChild(s('text', { x: x + w / 2, y: y + hh / 2 - (sub ? 3 : -5), 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: isNew ? C.neu : C.exDark }, title));
    if (sub) g.appendChild(s('text', { x: x + w / 2, y: y + hh / 2 + 16, 'text-anchor': 'middle', 'font-size': 13, fill: isNew ? C.neu : C.ink3 }, sub));
    if (isNew && extra !== false) g.appendChild(s('text', { x: x + w - 6, y: y + 14, 'text-anchor': 'end', 'font-size': 10.5, 'font-weight': 800, fill: C.neu, 'letter-spacing': '.06em' }, 'NEW'));
  }
  function label(g, x, y, text, color, opt) {
    opt = opt || {};
    var t = s('text', { x: x, y: y, 'text-anchor': opt.anchor || 'middle', 'font-size': opt.size || 14, 'font-weight': opt.weight || 700, fill: color });
    t.textContent = text;
    if (opt.rot) t.setAttribute('transform', 'rotate(' + opt.rot + ' ' + x + ' ' + y + ')');
    if (opt.halo !== false) { t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', opt.haloColor || '#fff'); t.setAttribute('stroke-width', 4); t.setAttribute('stroke-linejoin', 'round'); }
    g.appendChild(t);
  }
  function dryCooler(g, x, y, w, hh, title, sub, fansOn, hot) {
    g.appendChild(s('rect', { x: x, y: y, width: w, height: hh, rx: 8, fill: C.exSoft, stroke: C.ex, 'stroke-width': 2 }));
    var zz = 'M' + (x + 12) + ',' + (y + hh - 24);
    for (var i = 0; i <= 18; i++) zz += ' L' + (x + 12 + i * (w - 24) / 18) + ',' + (y + hh - (i % 2 ? 12 : 24));
    g.appendChild(s('path', { d: zz, fill: 'none', stroke: C.ex, 'stroke-width': 1.5 }));
    [0.2, 0.5, 0.8].forEach(function (f) { g.appendChild(U.fanIcon(x + w * f, y + 26, 15, C.exDark, fansOn)); });
    g.appendChild(s('text', { x: x + w / 2, y: y + hh + 19, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: C.exDark }, title));
    g.appendChild(s('text', { x: x + w / 2, y: y + hh + 35, 'text-anchor': 'middle', 'font-size': 13, fill: C.ink3 }, sub));
    if (hot) {
      var sun = s('g', { transform: 'translate(' + (x + w + 10) + ',' + (y - 2) + ')' });
      sun.appendChild(s('circle', { r: 11, fill: '#f6b73c' }));
      for (var k = 0; k < 8; k++) sun.appendChild(s('line', { x1: 0, y1: -15, x2: 0, y2: -19, stroke: '#f6b73c', 'stroke-width': 2.5, transform: 'rotate(' + k * 45 + ')', 'stroke-linecap': 'round' }));
      g.appendChild(sun);
    } else {
      g.appendChild(s('text', { x: x + w + 2, y: y + 6, 'font-size': 22, fill: '#40618a' }, '☾'));
    }
  }
  /* Our module: housing + 8 cassettes; air louvers + fan on the top or bottom face */
  function module(g, x, y, w, hh, mode, airPos) {
    var day = mode === 'day';
    g.appendChild(s('rect', { x: x, y: y, width: w, height: hh, rx: 8, fill: '#fff', stroke: C.neu, 'stroke-width': 3.2 }));
    var n = 8, pad = 14, cw = (w - 2 * pad) / n;
    for (var i = 0; i < n; i++) {
      var cx = x + pad + i * cw + cw * 0.18, ww = cw * 0.64;
      g.appendChild(s('rect', { x: cx, y: y + 24, width: ww, height: hh - 36, rx: 2, fill: day ? U.waxColor(0.75) : U.waxColor(0.12), stroke: '#b9a27a', 'stroke-width': 1 }));
      g.appendChild(s('rect', { x: cx + ww / 2 - 1.6, y: y + 20, width: 3.2, height: hh - 28, fill: day ? C.warm : '#c9cdd3' }));
    }
    g.appendChild(s('text', { x: x + w / 2, y: y + 16, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 800, fill: C.neu }, 'OUR MODULE'));
    var ly = airPos === 'bottom' ? y + hh : y - 9;
    g.appendChild(s('rect', { x: x + 14, y: ly, width: 40, height: 9, fill: C.neuSoft, stroke: C.neu, 'stroke-width': 1.6 }));
    for (var k = 0; k < 4; k++) g.appendChild(s('line', { x1: x + 18 + k * 9, y1: ly + 1, x2: x + 23 + k * 9, y2: ly + 8, stroke: C.neu, 'stroke-width': 1.4 }));
    g.appendChild(U.fanIcon(x + w - 30, airPos === 'bottom' ? y + hh + 12 : y - 12, 13, C.neu, !day));
  }
  function airArrows(g, arrow, x1, x2, yFar, yNear, day, labelY) {
    var cls = day ? '' : 'flow slow', dash = day ? null : '8 6';
    var grp = s('g', { class: day ? 'idle' : '' });
    grp.appendChild(s('path', { d: 'M' + x1 + ',' + yFar + ' L' + x1 + ',' + yNear, stroke: C.air, 'stroke-width': 4, fill: 'none', 'marker-end': arrow(C.air), class: cls, 'stroke-dasharray': dash }));
    var back = yNear + (yFar > yNear ? 4 : -4);
    grp.appendChild(s('path', { d: 'M' + x2 + ',' + back + ' L' + x2 + ',' + yFar, stroke: C.air, 'stroke-width': 4, fill: 'none', 'marker-end': arrow(C.air), class: cls, 'stroke-dasharray': dash }));
    g.appendChild(grp);
    if (!day) { label(g, x1, labelY, 'night air in', C.air, { size: 13 }); label(g, x2, labelY, 'out via fan', C.air, { size: 13 }); }
  }
  function signals(g, from, pts) {
    pts.forEach(function (p) { g.appendChild(s('path', { d: 'M' + from[0] + ',' + from[1] + ' L' + p[0] + ',' + p[1], stroke: C.neu, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', fill: 'none', opacity: 0.5 })); });
  }

  function build(el, site, mode, withModule) {
    var W = 640, H = 450;
    var svg = U.svgRoot(W, H, { role: 'img', 'aria-label': (withModule ? 'With module' : 'Existing system') + ' diagram' });
    var arrow = U.markers(svg, [C.air, C.neu, C.warm, C.cool, C.ex]);
    var g = s('g'); svg.appendChild(g);
    var day = mode === 'day';
    g.appendChild(s('rect', { x: 0, y: 0, width: W, height: H, rx: 10, fill: day ? '#fffaf0' : '#f1f6fb' }));
    var hotOut = day && !withModule;

    if (site === 'dc') {
      box(g, 14, 168, 150, 92, 'ex', 'Data center', 'facility heat exchanger');
      pipe(g, [[164, 192], [240, 192], [240, 83], [370, 83]], C.warm);
      dryCooler(g, 370, 40, 200, 86, 'Existing dry cooler', 'outdoor radiator + fans', true, day);
      pipe(g, [[570, 83], [612, 83], [612, withModule ? 300 : 410]], day ? LUKE : C.cool);
      pipe(g, [[612, withModule ? 300 : 410], [612, 410], [60, 410], [60, 260]], (withModule || !day) ? C.cool : LUKE);
      label(g, 200, 182, day ? '38 °C' : 'warm', C.warm);
      if (!withModule) {
        if (day) {
          label(g, 470, 200, 'Hot afternoon: water can\'t get', C.bad); label(g, 470, 218, 'below air + 4 °C → too warm', C.bad);
          label(g, 340, 436, 'needs ≤ 31.8 °C · gets ≈ 41 °C on a 37 °C afternoon', C.bad);
        } else label(g, 340, 436, 'Night: cool air, the dry cooler easily makes 31.8 °C', C.cool);
      } else {
        pipe(g, [[240, 192], [240, 300], [392, 300]], C.warm, { active: day });
        pipe(g, [[552, 300], [612, 300]], C.cool, { active: day });
        pipe(g, [[278, 300], [278, 372], [596, 372], [596, 300]], C.warm, { active: day, w: 5, slow: true });
        module(g, 392, 252, 160, 96, mode, 'top');
        g.appendChild(U.valveIcon(260, 300, C.neu, 'V1'));
        g.appendChild(U.pumpIcon(312, 300, C.neu, 'pump'));
        g.appendChild(U.valveIcon(360, 300, C.neu, 'VR'));
        g.appendChild(U.valveIcon(578, 300, C.neu, 'V2'));
        g.appendChild(U.valveIcon(440, 372, C.neu, 'VB bypass', false, [0, -12]));
        g.appendChild(s('circle', { cx: 612, cy: 300, r: 5, fill: C.ink2 }));
        g.appendChild(s('circle', { cx: 240, cy: 192, r: 5, fill: C.ink2 }));
        airArrows(g, arrow, 424, 524, 196, 238, day, 190);
        box(g, 76, 296, 130, 48, 'new', 'Controller', 'valves · pump · fan', false);
        signals(g, [206, 320], [[260, 306], [312, 308], [360, 306], [440, 364], [578, 306], [524, 246]]);
        if (day) {
          label(g, 578, 328, '31.8 °C', C.cool);
          label(g, 470, 200, 'dry cooler still runs but', C.ink3, { size: 13 });
          label(g, 470, 216, 'can\'t reach 31.8 °C alone', C.ink3, { size: 13 });
          label(g, 340, 436, 'Afternoon: wax melts, module sends 31.8 °C water', C.neu);
        } else {
          label(g, 340, 436, 'Night: V1 and V2 shut, fan pulls cool air through, wax refreezes', C.air);
        }
      }
    } else {
      box(g, 14, 40, 150, 86, 'ex', 'Turbine exhaust', 'hot vapor');
      pipe(g, [[164, 83], [370, 83]], C.warm, { w: 10 });
      label(g, 205, 70, 'hot vapor', C.warm);
      dryCooler(g, 370, 40, 200, 86, 'Existing air-cooled condenser', 'turns vapor back into liquid', true, day);
      pipe(g, [[570, 83], [612, 83], [612, 410], [164, 410]], hotOut ? LUKE : C.cool);
      box(g, 14, 382, 150, 56, 'ex', 'Liquid receiver', 'to feed pump');
      g.appendChild(s('path', { d: 'M34,382 L34,130', stroke: C.ex, 'stroke-width': 3, 'stroke-dasharray': '6 5', fill: 'none', 'marker-end': arrow(C.ex) }));
      label(g, 50, 256, 'back through the heat source', C.ink3, { size: 12, weight: 600, rot: -90, haloColor: day ? '#fffaf0' : '#f1f6fb' });
      if (!withModule) {
        if (day) { label(g, 440, 208, 'Hot afternoon: the condenser can\'t', C.bad); label(g, 440, 226, 'shed heat fast enough, so back-', C.bad); label(g, 440, 244, 'pressure rises: less electricity', C.bad); }
        else label(g, 440, 214, 'Night: cool air, full output', C.cool);
      } else {
        pipe(g, [[240, 83], [240, 196]], C.warm, { active: day, w: 7 });
        pipe(g, [[240, 272], [240, 410]], C.cool, { active: day, w: 6 });
        g.appendChild(s('circle', { cx: 240, cy: 83, r: 5, fill: C.ink2 }));
        g.appendChild(s('circle', { cx: 240, cy: 410, r: 5, fill: C.ink2 }));
        box(g, 176, 196, 128, 76, 'new', 'Auxiliary', 'condenser');
        pipe(g, [[304, 214], [432, 214]], C.warm, { active: day });
        pipe(g, [[432, 254], [304, 254]], C.cool, { active: day });
        pipe(g, [[336, 214], [336, 254]], C.warm, { active: day, w: 4, slow: true });
        module(g, 432, 190, 160, 92, mode, 'bottom');
        g.appendChild(U.valveIcon(318, 214, C.neu, 'V1'));
        g.appendChild(U.valveIcon(336, 234, C.neu, 'VB', true, [-17, 5]));
        g.appendChild(U.pumpIcon(370, 214, C.neu, 'pump'));
        g.appendChild(U.valveIcon(410, 214, C.neu, 'VR'));
        g.appendChild(U.valveIcon(390, 254, C.neu, 'V2', false, [0, 23]));
        airArrows(g, arrow, 462, 562, 336, 296, day, 352);
        box(g, 286, 316, 130, 48, 'new', 'Controller', 'valves · pump · fan', false);
        signals(g, [350, 316], [[318, 222], [336, 240], [370, 224], [410, 222], [390, 262], [562, 300]]);
        if (day) {
          label(g, 512, 181, '38 °C in → 31.8 °C back', C.neu, { size: 13 });
          label(g, 400, 426, 'Afternoon: part of the vapor condenses in a new auxiliary', C.neu);
          label(g, 400, 442, 'condenser, cooled by water the wax has chilled', C.neu);
        } else {
          label(g, 400, 434, 'Night: auxiliary loop idle; fan refreezes the wax', C.air);
        }
      }
    }
    el.innerHTML = '';
    el.appendChild(svg);
  }

  function notes() {
    var el = document.getElementById('what-notes');
    var geo = state.site === 'geo';
    var items = geo ? [
      ['new', '<b>New (purple):</b> the module, its pump, valves V1/V2 (isolation), VB (bypass) and VR (four-way reversing), the fan, the controller, <i>and</i> an auxiliary condenser. That condenser is a new pressure vessel, and the report leaves it out of the cost estimate.'],
      ['gray', '<b>When does it pay?</b> Only if colder condenser water raises turbine output. Break-even is about 0.175 kWh of extra electricity per kWh of heat diverted, and the plant\'s turbine curves are needed to know (report).'],
      ['gray', '<b>Size of a real one:</b> 1 MW of heat for 4 h needs 13,400 cassettes, 100.5 t of wax, 134 racks and 603 m². Center cost estimate: $8.26 M.']
    ] : [
      ['new', '<b>New (purple):</b> the module, its pump, valves V1/V2 (isolation), VB (bypass) and VR (four-way reversing), the fan and the controller, on a branch that can always be bypassed back to the existing cooler.'],
      ['gray', '<b>When does it pay?</b> Only during hours a chiller would otherwise run. The report estimates about $2.07 saved per 200 kWh event at $0.10/kWh.'],
      ['gray', '<b>Size of a real one:</b> 100 kW of heat for 2 h needs 700 cassettes, 5.25 t of wax, 7 racks and 31.5 m². Center cost estimate: $0.431 M.']
    ];
    el.innerHTML = items.map(function (it) { return '<div class="note ' + (it[0] === 'gray' ? 'gray' : '') + '">' + it[1] + '</div>'; }).join('');
  }

  function render() {
    build(document.getElementById('what-before'), state.site, state.mode, false);
    build(document.getElementById('what-after'), state.site, state.mode, true);
    notes();
  }

  Screens.what = {
    init: function () {
      U.seg('what-site', function (v) { state.site = v; render(); });
      U.seg('what-mode', function (v) { state.mode = v; render(); });
      render();
    }
  };
})();
