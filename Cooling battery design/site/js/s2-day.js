/* Screen 2 — How it works over 24 hours. Animated cutaway driven by the report's model. */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s, h = U.h;
  var DIS_START = 540, DIS_END = 600, NIGHT_START = 840; // minutes after 06:00 (15:00, 16:00, 20:00)
  var CELLS = 40, X0 = 190, X1 = 800, CW = (X1 - X0) / CELLS;
  var L = { airT: [84, 132], faceT: [132, 138], waxT: [138, 206], skinT: [206, 210], water: [210, 244], skinB: [244, 248], waxB: [248, 316], faceB: [316, 322], airB: [322, 370] };
  var dis, scen = {}, cur, t = 560, playing = false, last = 0, refs = {};

  function clock(tm) { var m = (360 + tm) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0'); }

  function prepare(key) {
    if (scen[key]) return scen[key];
    var parts = key.split('-'), st = parts[0], day = +parts[1];
    var rec = Model.recharge(st);
    var night = rec.nights.filter(function (n) { return n.day === day; })[0];
    // hourly air temperature, 06:00 day -> 05:00 next day
    var temps = [];
    for (var hr = 6; hr < 30; hr++) { var ob = Model.obsAt(st, day, hr); temps.push(ob ? ob.temp : null); }
    var filled = temps.slice();
    for (var i = 0; i < filled.length; i++) if (filled[i] === null) {
      var a = i - 1, b = i + 1; while (b < filled.length && temps[b] === null) b++;
      filled[i] = a >= 0 && b < filled.length ? filled[a] + (temps[b] - filled[a]) * (i - a) / (b - a) : (a >= 0 ? filled[a] : temps[b]);
    }
    // cumulative energy removed during discharge (power + 5 W housing gain), per 20 s sample
    var cum = [0];
    dis.series.forEach(function (p, k) { cum.push(cum[k] + (p.power + 5) * 20 / 3600); });
    var S0 = night.dayStartInventory, supplied = night.supplied, endDay = S0 - supplied;
    var nightQ = night.hours.map(function (x) { return x.q; });
    var sc = { key: key, st: st, day: day, night: night, temps: temps, filled: filled, cum: cum, S0: S0, endDay: endDay, nightQ: nightQ, gain: rec.gain };
    sc.soc = function (tm) {
      if (tm < DIS_START) return S0;
      if (tm < DIS_END) { var k = Math.min(cum.length - 1, Math.floor((tm - DIS_START) * 3)); return Math.max(0, S0 - Math.min(supplied, cum[k])); }
      if (tm < NIGHT_START) { var used = Math.min(supplied, cum[cum.length - 1]); return S0 - used - (supplied - used) * (tm - DIS_END) / (NIGHT_START - DIS_END); }
      var hrs = (tm - NIGHT_START) / 60, acc = 0;
      for (var j = 0; j < 10; j++) { var frac = Math.max(0, Math.min(1, hrs - j)); acc += nightQ[j] * frac; }
      return Math.min(120, endDay + acc);
    };
    sc.air = function (tm) { var x = tm / 60, i0 = Math.min(23, Math.floor(x)), i1 = Math.min(23, i0 + 1), f = x - Math.floor(x); return filled[i0] + (filled[i1] - filled[i0]) * f; };
    sc.airObs = function (tm) { return temps[Math.min(23, Math.floor(tm / 60))]; };
    scen[key] = sc;
    return sc;
  }

  function meltAt(sc, tm) {
    var last = dis.melt[dis.melt.length - 1];
    if (tm < DIS_START) { var f0 = 1 - sc.S0 / 120; return last.map(function () { return f0; }); }
    if (tm < DIS_END) {
      var x = (tm - DIS_START), k = Math.floor(x), f = x - k, a = dis.melt[k], b = dis.melt[Math.min(dis.melt.length - 1, k + 1)];
      return a.map(function (v, i) { return v + (b[i] - v) * f; });
    }
    if (tm < NIGHT_START) return last;
    var socNow = sc.soc(tm), ratio = (120 - socNow) / Math.max(1e-6, 120 - sc.endDay);
    return last.map(function (v) { return v * ratio; });
  }

  function phase(sc, tm) {
    if (tm >= DIS_START && tm < DIS_END) return sc.soc(tm) <= 0.01 ? 'empty' : 'discharge';
    if (tm >= NIGHT_START) {
      var hr = Math.min(9, Math.floor((tm - NIGHT_START) / 60));
      var q = sc.nightQ[hr];
      var full = sc.soc(tm) >= 119.999;
      if (full) return 'full';
      return q > 0 ? 'charge' : 'toowarm';
    }
    return 'standby';
  }

  /* ---------- static cutaway ---------- */
  function buildCutaway() {
    var W = 900, H = 488;
    var svg = U.svgRoot(W, H, { role: 'img', 'aria-label': 'Animated cutaway of one cassette' });
    var arrow = U.markers(svg, [C.air, C.warm, C.cool, C.ink3]);
    refs.sky = s('rect', { x: 0, y: 0, width: W, height: 66, rx: 10 }); svg.appendChild(refs.sky);
    refs.sun = s('g'); svg.appendChild(refs.sun);
    refs.sunDisc = s('circle', { r: 15 }); refs.sun.appendChild(refs.sunDisc);
    refs.moonCut = s('circle', { r: 13, cx: 7, cy: -5 }); refs.sun.appendChild(refs.moonCut);
    refs.skyText = s('text', { x: 16, y: 40, 'font-size': 17, 'font-weight': 700 }); svg.appendChild(refs.skyText);
    refs.skyText2 = s('text', { x: W - 16, y: 40, 'font-size': 15, 'font-weight': 600, 'text-anchor': 'end' }); svg.appendChild(refs.skyText2);

    var g = s('g'); svg.appendChild(g);
    // layer labels
    var labels = [['Air gap + fins', L.airT], ['Aluminum face', L.faceT, true], ['Wax pouch', L.waxT], ['Water plate', L.water], ['Wax pouch', L.waxB], ['Aluminum face', L.faceB, true], ['Air gap + fins', L.airB]];
    labels.forEach(function (l) {
      var y = (l[1][0] + l[1][1]) / 2 + 4;
      g.appendChild(s('text', { x: 12, y: y, 'font-size': l[2] ? 11 : 13, 'font-weight': l[2] ? 500 : 700, fill: l[2] ? C.ink3 : C.ink2 }, l[0]));
    });
    // air gaps
    [L.airT, L.airB].forEach(function (a, idx) {
      g.appendChild(s('rect', { x: X0, y: a[0], width: X1 - X0, height: a[1] - a[0], fill: '#f4fbfb', stroke: '#cfe3e3' }));
      for (var i = 0; i < CELLS; i += 2) {
        var fy = idx === 0 ? a[1] - 12 : a[0];
        g.appendChild(s('rect', { x: X0 + i * CW + CW / 2 - 1.5, y: fy, width: 3, height: 12, fill: C.metal }));
      }
    });
    refs.airLines = [];
    [L.airT, L.airB].forEach(function (a, idx) {
      var ys = idx === 0 ? [a[0] + 12, a[0] + 26] : [a[1] - 26, a[1] - 12];
      ys.forEach(function (y) {
        var ln = s('line', { x1: X0 + 6, x2: X1 - 6, y1: y, y2: y, stroke: C.air, 'stroke-width': 3.2, 'stroke-dasharray': '14 12', 'stroke-linecap': 'round' });
        g.appendChild(ln); refs.airLines.push(ln);
      });
    });
    refs.airTxt = [s('text', { x: X0 + 10, y: L.airT[0] + 20, 'font-size': 12, 'font-weight': 700, fill: C.air }), s('text', { x: X0 + 10, y: L.airB[0] + 20, 'font-size': 12, 'font-weight': 700, fill: C.air })];
    refs.airTxt.forEach(function (x) { x.setAttribute('paint-order', 'stroke'); x.setAttribute('stroke', '#f4fbfb'); x.setAttribute('stroke-width', 5); g.appendChild(x); });
    // faces & skins
    [L.faceT, L.faceB].forEach(function (a) { g.appendChild(s('rect', { x: X0, y: a[0], width: X1 - X0, height: a[1] - a[0], fill: C.metal })); });
    [L.skinT, L.skinB].forEach(function (a) { g.appendChild(s('rect', { x: X0, y: a[0], width: X1 - X0, height: a[1] - a[0], fill: '#9aa3ad' })); });
    // wax cells: solid background + liquid rect next to water plate
    refs.liqT = []; refs.liqB = []; refs.waterSeg = [];
    for (var i = 0; i < CELLS; i++) {
      var x = X0 + i * CW;
      g.appendChild(s('rect', { x: x, y: L.waxT[0], width: CW + 0.3, height: L.waxT[1] - L.waxT[0], fill: '#fff' }));
      g.appendChild(s('rect', { x: x, y: L.waxB[0], width: CW + 0.3, height: L.waxB[1] - L.waxB[0], fill: '#fff' }));
      var lt = s('rect', { x: x, width: CW + 0.3, fill: C.wax }); g.appendChild(lt); refs.liqT.push(lt);
      var lb = s('rect', { x: x, y: L.waxB[0], width: CW + 0.3, fill: C.wax }); g.appendChild(lb); refs.liqB.push(lb);
      var ws = s('rect', { x: x, y: L.water[0], width: CW + 0.3, height: L.water[1] - L.water[0] }); g.appendChild(ws); refs.waterSeg.push(ws);
    }
    // pouch outlines
    [L.waxT, L.waxB].forEach(function (a) { g.appendChild(s('rect', { x: X0, y: a[0], width: X1 - X0, height: a[1] - a[0], fill: 'none', stroke: '#c9b28a', 'stroke-width': 1.2 })); });
    refs.waterFlow = s('line', { x1: X0 + 4, x2: X1 - 4, y1: (L.water[0] + L.water[1]) / 2, y2: (L.water[0] + L.water[1]) / 2, stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '10 14', opacity: 0.9 });
    g.appendChild(refs.waterFlow);
    refs.waterTxt = s('text', { x: (X0 + X1) / 2, y: (L.water[0] + L.water[1]) / 2 + 5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700 }); g.appendChild(refs.waterTxt);
    // headers
    refs.hdrL = s('rect', { x: X0 - 26, y: L.water[0] - 10, width: 24, height: L.water[1] - L.water[0] + 20, rx: 5 });
    refs.hdrR = s('rect', { x: X1 + 2, y: L.water[0] - 10, width: 24, height: L.water[1] - L.water[0] + 20, rx: 5 });
    g.appendChild(refs.hdrL); g.appendChild(refs.hdrR);
    refs.inArrow = s('path', { 'stroke-width': 5, fill: 'none' }); g.appendChild(refs.inArrow);
    refs.outArrow = s('path', { 'stroke-width': 5, fill: 'none' }); g.appendChild(refs.outArrow);
    refs.inTxt = s('text', { 'font-size': 14, 'font-weight': 800, 'text-anchor': 'middle' }); g.appendChild(refs.inTxt);
    refs.outTxt = s('text', { 'font-size': 14, 'font-weight': 800, 'text-anchor': 'middle' }); g.appendChild(refs.outTxt);
    refs.arrowFn = arrow;
    // flip note
    refs.flipTxt = s('text', { x: (X0 + X1) / 2, y: L.airB[1] + 22, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, fill: C.ink3 }); g.appendChild(refs.flipTxt);
    // caption box
    refs.cap = s('text', { x: 16, y: 430, 'font-size': 16, 'font-weight': 700, fill: C.ink }); svg.appendChild(refs.cap);
    refs.cap2 = s('text', { x: 16, y: 454, 'font-size': 14, fill: C.ink2 }); svg.appendChild(refs.cap2);
    svg.appendChild(s('text', { x: W - 12, y: 480, 'text-anchor': 'end', 'font-size': 11, fill: C.ink3 }, 'Schematic, thickness exaggerated. In the real box air crosses the plates at right angles to the water.'));
    document.getElementById('day-cutaway').appendChild(svg);
  }

  function buildGauges() {
    var el = document.getElementById('day-gauges');
    el.innerHTML =
      '<div class="gauge"><h4>Time</h4><div class="big" id="g-clock">15:20</div><div id="g-phase"></div></div>' +
      '<div class="gauge"><h4>Wax state of charge</h4><div id="g-soc-bar"></div><div class="sub" id="g-soc"></div></div>' +
      '<div class="gauge"><h4>Water through the box</h4><div class="big" id="g-water" style="font-size:20px"></div><div class="sub" id="g-water2"></div></div>' +
      '<div class="gauge"><h4>Outdoor air</h4><div class="big" id="g-air"></div><div id="g-air-bar"></div><div class="sub" id="g-air2"></div></div>' +
      '<div class="gauge"><h4>Fan</h4><div style="display:flex;gap:10px;align-items:center"><div id="g-fan"></div><div><div class="big" id="g-fan-t" style="font-size:20px"></div><div class="sub" id="g-fan2"></div></div></div></div>';
  }

  function socBar(soc) {
    var W = 260, H = 34, svg = U.svgRoot(W, H + 4);
    var w = (W - 14) * (soc / 120);
    svg.appendChild(s('rect', { x: 1, y: 2, width: W - 14, height: H, rx: 6, fill: C.wax, stroke: '#b9a27a' }));
    svg.appendChild(s('rect', { x: 1, y: 2, width: Math.max(0, w), height: H, rx: 6, fill: '#fff', stroke: '#b9a27a' }));
    svg.appendChild(s('rect', { x: W - 12, y: 12, width: 8, height: 14, rx: 2, fill: '#b9a27a' }));
    svg.appendChild(s('text', { x: (W - 14) / 2, y: 24, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: C.ink }, U.fmt(soc, 0) + ' / 120 Wh solid'));
    return svg;
  }
  function airBar(T) {
    var W = 260, H = 30, svg = U.svgRoot(W, H);
    var lo = 5, hi = 45, X = function (v) { return 4 + (v - lo) / (hi - lo) * (W - 8); };
    svg.appendChild(s('rect', { x: X(lo), y: 9, width: X(26) - X(lo), height: 10, rx: 4, fill: '#d6f0f0' }));
    svg.appendChild(s('rect', { x: X(26), y: 9, width: X(hi) - X(26), height: 10, rx: 4, fill: '#f8dede' }));
    svg.appendChild(s('line', { x1: X(26), x2: X(26), y1: 4, y2: 24, stroke: C.air, 'stroke-width': 2 }));
    svg.appendChild(s('text', { x: X(26), y: 30, 'font-size': 10, 'text-anchor': 'middle', fill: C.air, 'font-weight': 700 }, '26 °C'));
    svg.appendChild(s('circle', { cx: X(Math.max(lo, Math.min(hi, T))), cy: 14, r: 7, fill: T < 26 ? C.air : C.warm, stroke: '#fff', 'stroke-width': 2 }));
    return svg;
  }

  function buildStrip(sc) {
    var el = document.getElementById('day-strip'); el.innerHTML = '';
    var W = 1000, H = 96;
    var air = sc.filled.map(function (v, i) { return [i * 60 + 30, v]; });
    var socPts = []; for (var tm = 0; tm <= 1440; tm += 10) socPts.push([tm, sc.soc(tm)]);
    var c1 = U.chart({ width: W, height: H, margin: { l: 22, r: 22, t: 8, b: 20 }, x: { min: 0, max: 1440, ticks: [0, 180, 360, 540, 720, 900, 1080, 1260, 1440], fmt: clock },
      y: { min: 0, max: 48 },
      bands: [{ x0: DIS_START, x1: DIS_END, fill: '#fde3e3' }, { x0: NIGHT_START, x1: 1440, fill: '#e6eef8' }],
      areas: [{ points: socPts.map(function (p) { return [p[0], p[1] / 120 * 46]; }), fill: C.neu, opacity: 0.12 }],
      hlines: [{ y: 26, color: C.air, width: 1.5, dash: '5 4', label: '26 °C recharge threshold', left: true }],
      series: [{ points: air, color: C.ink2, width: 2 }, { points: socPts.map(function (p) { return [p[0], p[1] / 120 * 46]; }), color: C.neu, width: 1.6, dash: '4 3' }],
      texts: [{ x: 570, y: 44, text: 'discharge', color: C.warm, size: 11 }, { x: 1140, y: 44, text: 'night recharge window', color: '#40618a', size: 11 }]
    });
    refs.cursor = s('line', { y1: 8, y2: H - 20, stroke: C.neu, 'stroke-width': 2.5 });
    c1.appendChild(refs.cursor);
    refs.stripX = c1.X;
    var legend = h('div', { class: 'small-note', style: 'display:flex;gap:16px;margin:0 0 2px 4px' },
      h('span', { html: '<b style="color:#4a5563">━</b> outdoor air temperature (°C)' }),
      h('span', { html: '<b style="color:#8b3fd9">┅</b> wax state of charge (0–120 Wh)' }));
    el.appendChild(legend);
    el.appendChild(c1);
  }

  function update() {
    var sc = cur, tm = t;
    var ph = phase(sc, tm), soc = sc.soc(tm), melt = meltAt(sc, tm);
    var airNow = sc.air(tm), airObs = sc.airObs(tm);
    var flowing = ph === 'discharge';
    var fanOn = ph === 'charge';
    // sky
    var hourOfDay = ((360 + tm) / 60) % 24;
    var isDay = hourOfDay >= 6 && hourOfDay < 20;
    var dusk = hourOfDay >= 18.5 && hourOfDay < 20.5;
    refs.sky.setAttribute('fill', isDay ? (dusk ? '#fde2c4' : '#e3f1fb') : '#1f2d47');
    var arcF = isDay ? (hourOfDay - 6) / 14 : ((hourOfDay - 20 + 24) % 24) / 10;
    refs.sun.setAttribute('transform', 'translate(' + (240 + arcF * 420) + ',' + (40 - Math.sin(arcF * Math.PI) * 22) + ')');
    refs.sunDisc.setAttribute('fill', isDay ? '#f6b73c' : '#e8ecf5');
    refs.moonCut.setAttribute('fill', isDay ? 'none' : '#1f2d47');
    refs.skyText.setAttribute('fill', isDay ? C.ink : '#fff');
    refs.skyText2.setAttribute('fill', isDay ? C.ink2 : '#d5def0');
    var place = sc.st === 'WMC' ? 'Winnemucca, Nevada' : 'Phoenix, Arizona';
    var dateLbl = 'Jul ' + (tm >= 1080 ? sc.day + 1 : sc.day) + ', 2023';
    refs.skyText.textContent = clock(tm) + '  ·  outdoor air ' + U.fmt(airNow, 1) + ' °C';
    refs.skyText2.textContent = place + ' · ' + dateLbl;

    // wax cells
    var waxH = L.waxT[1] - L.waxT[0];
    for (var i = 0; i < CELLS; i++) {
      var f = Math.max(0, Math.min(1, melt[i]));
      var lh = f * waxH;
      refs.liqT[i].setAttribute('y', L.waxT[1] - lh); refs.liqT[i].setAttribute('height', lh);
      refs.liqB[i].setAttribute('height', lh);
    }
    // water
    var sample = null, prof = null;
    if (flowing) {
      var kk = Math.min(dis.series.length - 1, Math.floor((tm - DIS_START) * 3));
      sample = dis.series[kk];
      prof = dis.profiles[Math.min(dis.profiles.length - 1, Math.floor(tm - DIS_START))];
    }
    var flipped = sample ? sample.flipped : false;
    for (var j = 0; j < CELLS; j++) {
      refs.waterSeg[j].setAttribute('fill', flowing ? U.waterColor(prof.temps[j]) : '#dfe7ef');
    }
    refs.waterFlow.setAttribute('class', flowing ? 'flow' + (flipped ? ' rev' : '') : '');
    refs.waterFlow.setAttribute('visibility', flowing ? 'visible' : 'hidden');
    refs.waterTxt.textContent = flowing ? '' : 'water idle · plant cooled normally (bypass)';
    refs.waterTxt.setAttribute('fill', C.ink3);
    var yIn = L.water[0] - 10, inLeft = !flipped;
    var hx = inLeft ? X0 - 14 : X1 + 14, ox = inLeft ? X1 + 14 : X0 - 14;
    refs.hdrL.setAttribute('fill', flowing ? (inLeft ? C.warm : U.waterColor(sample.plateOut)) : '#dfe3e8');
    refs.hdrR.setAttribute('fill', flowing ? (inLeft ? U.waterColor(sample.plateOut) : C.warm) : '#dfe3e8');
    if (flowing) {
      refs.inArrow.setAttribute('d', 'M' + hx + ',86 L' + hx + ',' + (yIn - 4));
      refs.inArrow.setAttribute('stroke', C.warm); refs.inArrow.setAttribute('marker-end', refs.arrowFn(C.warm));
      refs.outArrow.setAttribute('d', 'M' + ox + ',' + (yIn - 2) + ' L' + ox + ',88');
      refs.outArrow.setAttribute('stroke', C.cool); refs.outArrow.setAttribute('marker-end', refs.arrowFn(C.cool));
      refs.inTxt.setAttribute('x', hx); refs.inTxt.setAttribute('y', 80); refs.inTxt.setAttribute('fill', C.warm); refs.inTxt.textContent = 'in 38.0 °C';
      refs.outTxt.setAttribute('x', ox); refs.outTxt.setAttribute('y', 80); refs.outTxt.setAttribute('fill', C.cool); refs.outTxt.textContent = 'out ' + U.fmt(sample.plateOut, 1) + ' °C';
      refs.flipTxt.textContent = 'Water direction flips every 10 min (four-way valve VR) so both ends of the wax melt evenly · now flowing ' + (inLeft ? 'left → right' : 'right → left');
    } else {
      ['inArrow', 'outArrow'].forEach(function (k) { refs[k].setAttribute('d', ''); refs[k].removeAttribute('marker-end'); });
      refs.inTxt.textContent = ''; refs.outTxt.textContent = '';
      refs.flipTxt.textContent = '';
    }
    // air
    refs.airLines.forEach(function (ln) { ln.setAttribute('class', fanOn ? 'flow slow' : ''); ln.setAttribute('opacity', fanOn ? 1 : 0.12); });
    refs.airTxt[0].textContent = fanOn ? 'night air ' + U.fmt(airNow, 1) + ' °C →' : (ph === 'toowarm' ? 'dampers shut: air too warm to refreeze wax' : 'dampers shut');
    refs.airTxt[1].textContent = fanOn ? 'night air →' : '';
    refs.airTxt.forEach(function (x) { x.setAttribute('fill', fanOn ? C.air : C.ink3); });

    // caption
    var cap = '', cap2 = '';
    if (ph === 'discharge') { cap = 'Afternoon peak: hot water melts the wax (white → amber), starting next to the water plate.'; cap2 = 'Water leaves the plates at ' + U.fmt(sample.plateOut, 1) + ' °C; the bypass valve VB blends in warm water so the plant gets exactly ' + U.fmt(sample.outlet, 1) + ' °C at 100 W.'; }
    else if (ph === 'empty') { cap = 'The wax is used up: the load goes back to the existing cooler.'; cap2 = 'This is what a missed recharge looks like the next afternoon.'; }
    else if (ph === 'charge') { cap = 'Night: the fan pulls ' + U.fmt(airNow, 1) + ' °C air through the finned gaps and the wax refreezes from the outside in.'; cap2 = 'Recovering about ' + U.fmt(sc.nightQ[Math.min(9, Math.floor((tm - NIGHT_START) / 60))], 0) + ' Wh this hour (report formula: 5.54 × (26 − air) − 2).'; }
    else if (ph === 'toowarm') { cap = 'Night, but the air is ' + U.fmt(airNow, 1) + ' °C, above the 26 °C threshold. The fan stays off and the wax stays melted.'; cap2 = 'More fan power can\'t help: air warmer than 26 °C can\'t pull heat out of the wax.'; }
    else if (ph === 'full') { cap = 'All the wax is solid again: the battery is full and the fan switches off.'; cap2 = 'Ready for tomorrow afternoon.'; }
    else if (tm < DIS_START) { cap = 'Morning: the battery waits, fully charged with solid wax. The plant is cooled normally.'; cap2 = 'It discharges only during the hottest hour (modeled 15:00–16:00: 100 W for 1 h).'; }
    else { cap = 'Evening: the battery waits. Water is bypassed; dampers are shut so warm air can\'t leak in.'; cap2 = 'Recharge starts at 20:00 if the air is below 26 °C.'; }
    refs.cap.textContent = cap; refs.cap2.textContent = cap2;

    // gauges
    document.getElementById('g-clock').textContent = clock(tm);
    var pills = { discharge: ['DISCHARGING', '#fde3e3', C.warm], empty: ['EMPTY: back to dry cooler', '#fde3e3', C.bad], charge: ['RECHARGING', '#d7f2f2', '#0c6e6e'], toowarm: ['CAN\'T RECHARGE: air too warm', '#fdeaea', C.bad], full: ['FULL', '#e3f4ea', C.good], standby: ['STANDBY', '#eef0f3', C.ink2] };
    var pp = pills[ph];
    document.getElementById('g-phase').innerHTML = '<span class="mode-pill" style="background:' + pp[1] + ';color:' + pp[2] + '">' + pp[0] + '</span>';
    var socEl = document.getElementById('g-soc-bar'); socEl.innerHTML = ''; socEl.appendChild(socBar(soc));
    document.getElementById('g-soc').textContent = U.fmt(soc / 1.2, 0) + '% charged · white = solid wax (cold stored), amber = melted';
    if (flowing) {
      document.getElementById('g-water').innerHTML = '<span style="color:' + C.warm + '">38.0</span> → <span style="color:' + C.cool + '">' + U.fmt(sample.outlet, 1) + ' °C</span>';
      document.getElementById('g-water2').textContent = 'in → delivered (plates ' + U.fmt(sample.plateOut, 1) + ' °C, ' + U.fmt(sample.fraction * 100, 0) + '% of flow through plates)';
    } else {
      document.getElementById('g-water').innerHTML = '<span style="color:' + C.ink3 + '">no flow</span>';
      document.getElementById('g-water2').textContent = 'valves V1/V2 closed, pump off';
    }
    document.getElementById('g-air').innerHTML = '<span style="color:' + (airNow < 26 ? C.air : C.warm) + '">' + U.fmt(airNow, 1) + ' °C</span>';
    var ab = document.getElementById('g-air-bar'); ab.innerHTML = ''; ab.appendChild(airBar(airNow));
    document.getElementById('g-air2').textContent = (airObs === null ? 'observation missing this hour (no credit) · ' : '') + (airNow < 26 ? U.fmt(26 - airNow, 1) + ' °C below the recharge threshold' : U.fmt(airNow - 26, 1) + ' °C above the recharge threshold');
    var fanEl = document.getElementById('g-fan'); fanEl.innerHTML = '';
    var fsvg = U.svgRoot(48, 48, { width: 48, height: 48 }); fsvg.appendChild(U.fanIcon(24, 24, 20, fanOn ? C.air : C.ex, fanOn)); fanEl.appendChild(fsvg);
    document.getElementById('g-fan-t').innerHTML = fanOn ? '<span style="color:' + C.air + '">ON</span>' : '<span style="color:' + C.ink3 + '">OFF</span>';
    var recovered = tm >= NIGHT_START ? soc - sc.endDay : 0;
    document.getElementById('g-fan2').textContent = fanOn ? '45 m³/h, ~1.75 W electric · recovered ' + U.fmt(recovered, 0) + ' Wh so far tonight' : (tm >= NIGHT_START ? 'recovered ' + U.fmt(recovered, 0) + ' Wh tonight' : 'runs only at night');

    if (refs.cursor) { var cx = refs.stripX(tm); refs.cursor.setAttribute('x1', cx); refs.cursor.setAttribute('x2', cx); }
    document.getElementById('day-slider').value = Math.round(tm);
  }

  function setScenario(key) { cur = prepare(key); buildStrip(cur); update(); }

  function loop(ts) {
    if (!playing) return;
    var dt = last ? (ts - last) / 1000 : 0; last = ts;
    var base = +document.getElementById('day-speed').value * 10; // sim-minutes per real second
    var rate = (t >= DIS_START && t < DIS_END) ? base * 0.18 : base;
    t += dt * rate;
    if (t >= 1440) t = 0;
    update();
    requestAnimationFrame(loop);
  }
  function setPlaying(p) {
    playing = p; last = 0;
    var b = document.getElementById('day-play');
    b.textContent = p ? '❚❚' : '▶'; b.setAttribute('aria-label', p ? 'Pause' : 'Play');
    if (p) requestAnimationFrame(loop);
  }

  Screens.day = {
    init: function () {
      dis = Model.discharge({ record: true });
      buildCutaway(); buildGauges();
      U.seg('day-night', setScenario);
      document.getElementById('day-slider').addEventListener('input', function (e) { t = +e.target.value; update(); });
      document.getElementById('day-play').addEventListener('click', function () { setPlaying(!playing); });
      setScenario('WMC-21');
    },
    hide: function () { setPlaying(false); }
  };
})();
