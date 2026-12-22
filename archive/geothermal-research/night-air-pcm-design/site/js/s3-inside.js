/* Screen 3 — Inside the box: clickable exploded views redrawn from drawings 04, 05, 06. */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s;
  var view = 'cassette', selected = null;

  var PARTS = {
    plate: { name: 'Water cold plate', color: C.cool, material: 'Aluminum, vacuum-brazed (bonded) core, made by a qualified shop', size: '8 per module. Active face 250 × 200 mm (270 × 220 overall). Two 0.8 mm skins around a 1.0 mm-tall channel split into 20 parallel lanes about 9 mm wide.', flow: 'Whole module: 0.232 L/min (about 0.03 L/min per plate)', why: 'Carries the plant\'s water past the wax inside its own pressure wall, so the wax never touches the water. Thin plates put a lot of metal area right next to the wax.' },
    pouch: { name: 'Wax pouch (phase-change material, PCM)', color: C.wax, material: 'RT28HC paraffin wax (melts 27–29 °C) sealed in 0.1 mm foil-laminate film', size: '16 pouches, one on each side of each plate. 187.5 g each, 3 kg total. 5.2 mm cavity: melted wax is 4.87 mm thick, solid wax 4.26 mm.', why: 'This is the battery. Melting absorbs about 180 kJ per kg (the design value) at almost constant temperature. Pouches are filled and sealed off-line and can be swapped out.' },
    lobe: { name: 'Expansion lobe', color: C.wax, material: 'Compliant pocket at the pouch edge, outside the heat-transfer face', size: 'At least 45 mL per pouch. The wax grows from 213 mL solid to 244 mL liquid (+14%).', why: 'Melting wax expands. Without somewhere to go it would balloon the pouch and push the face off the plate, and even a 0.1 mm air film would badly block heat flow.' },
    face: { name: 'Aluminum face + fins', color: C.ink2, material: '0.5 mm aluminum face, spring-backed. Straight 0.3 mm aluminum fins.', size: '16 faces. Fins are 2 mm high on a 10 mm pitch and run the 250 mm length of the airflow.', why: 'Springs keep the face pressed onto the wax as it shrinks while freezing. Fins give the night air more surface to pull heat from.' },
    airgap: { name: 'Air gap', color: C.air, material: 'Ducted channel, edges sealed so air can\'t bypass', size: '9 gaps, 8 mm wide, with at least 4 mm clear between opposing fins. Total airflow 45 m³/h, about 0.87 m/s in the gaps.', why: 'At night, outdoor air flowing through here freezes the wax. No water ever enters the gaps, and by day dampers close them.' },
    cassette: { name: 'Cassette', color: C.neu, material: 'One water plate + 2 wax pouches + 2 aluminum faces', size: 'About 14 mm thick: 0.5 + 5.2 + (0.8 + 1.0 + 0.8) + 5.2 + 0.5 mm. 8 per module.', why: 'Both faces of each water plate are active. A cassette slides out on rails for service.' },
    headers: { name: 'Water headers', color: C.warm, material: 'Reverse-return manifolds with matched restrictors, pressure taps, high-point bleeds and low-point drains', size: '2 headers, 12 mm bore, each feeding 8 branches of about 4 mm bore.', why: 'Each plate gets only about 0.03 L/min. If the flow isn\'t shared evenly, a few plates do all the work and melt out early.' },
    valves: { name: 'Pump + valves V1, V2, VB, VR', color: C.neu, material: 'Variable low-voltage pump, motorized valves, short 6 mm hoses, relief valve and air vent', size: 'Pump: 0.232 L/min, about 3 W. V1/V2 isolate the box; VB is the modulating bypass; VR is the four-way reversing valve.', why: 'VB blends in warm water to hold exactly 31.8 °C. VR flips the water direction every 10 min so the inlet end doesn\'t melt out first. With the bypass open, plant cooling never depends on the box.' },
    housing: { name: 'Frame and housing', color: C.neu, material: 'Aluminum frame, 25 mm foil-faced mineral-wool liner, sealed; removable insulated lid; stainless catch pan, rails and leak strip', size: '460 wide × 400 deep × 380 high mm (desk prototype). Plate stack 184 mm wide before rails.', why: 'Keeps afternoon heat away from the stored cold and catches any leak before it reaches equipment.' },
    fan: { name: 'Draw-through fan', color: C.air, material: 'Variable-speed centrifugal blower, downstream of the plates', size: '45 m³/h at 35 Pa. About 1.75 W electric, assuming 25% wire-to-air efficiency: 14 Wh over 8 h.', why: 'Runs only at night, pulling outdoor air through the gaps. It is the main electricity cost of the design.' },
    dampers: { name: 'Dampers + filter', color: C.air, material: '2 insulated backdraft/isolation dampers, coarse pull-out filter, inlet screen', size: 'Sized to the 460 × 380 mm face', why: 'Closed by day so hot air can\'t leak in and melt the wax. The filter keeps dust and pollen out of the narrow 8 mm gaps.' },
    controller: { name: 'Controller', color: C.neu, material: 'Microcontroller/logger, isolated 12 or 24 V drivers, independent heater and pressure protection', size: 'Reads 2 water probes, 4 core probes, 2 air probes, humidity, flow, air pressure drop and power meters', why: 'Charges only when the air is cold enough, and discharges only with hot water, demand, charge left and proven flow. Estimates charge from flow × temperature difference, because one thermometer on a melting plateau can\'t tell how much wax is still solid. Any fault drops it to bypass.' },
    buffer: { name: 'Outlet buffer', color: C.cool, material: 'Insulated, baffled mixing vessel downstream of the bypass tee', size: '250 mL', why: 'When VR flips, 38 °C water can slip straight through for about 1 s. The buffer smooths this to a rise of about 0.1 K, within the 0.2 K margin.' }
  };

  function info(id) {
    var el = document.getElementById('inside-info');
    if (!id) {
      el.innerHTML = '<div class="kicker" style="color:' + C.neu + '">How to use</div><h2>Click a part</h2><p class="hint" style="margin-top:8px">Every colored shape in the drawing is clickable. You\'ll see what it is, what it\'s made of, how big it is, and why it\'s there.</p>' +
        '<div class="why" style="margin-top:14px"><b>Big picture:</b> water and air never meet. Water stays inside the blue plates and air stays in the gaps; the wax sits between them and passes heat both ways. By day, heat goes from the water into the wax. At night, it goes from the wax into the air.</div>' +
        '<div style="margin-top:14px">' + U_stackMath() + '</div>';
      return;
    }
    var p = PARTS[id];
    el.innerHTML = '<div class="kicker" style="color:' + p.color + '">Part</div><h2>' + p.name + '</h2>' +
      '<dl><dt>Material</dt><dd>' + p.material + '</dd><dt>Size</dt><dd>' + p.size + '</dd>' + (p.flow ? '<dt>Flow</dt><dd>' + p.flow + '</dd>' : '') + '</dl>' +
      '<div class="why"><b>Why it\'s there:</b> ' + p.why + '</div>';
  }
  function U_stackMath() {
    return '<div class="small-note"><b>Stack math (drawing 06):</b><br>8 cassettes × 14 mm + 9 air gaps × 8 mm = <b>184 mm</b><br>Wax: 3 kg over 0.8 m² of plate face → 4.87 mm thick when melted.</div>';
  }

  function part(id, kids) {
    var g = s('g', { class: 'part' + (selected === id ? ' sel' : ''), 'data-part': id, tabindex: 0, role: 'button', 'aria-label': PARTS[id].name });
    kids.forEach(function (k) { g.appendChild(k); });
    g.addEventListener('click', function (e) { e.stopPropagation(); select(id); });
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); } });
    return g;
  }
  function label(svg, x, y, tx, ty, text, sub, color) {
    svg.appendChild(s('path', { d: 'M' + x + ',' + y + ' L' + tx + ',' + ty, stroke: C.ink3, 'stroke-width': 1, fill: 'none' }));
    svg.appendChild(s('circle', { cx: x, cy: y, r: 3, fill: C.ink3 }));
    var anchor = tx < x ? 'end' : 'start', dx = tx < x ? -4 : 4;
    svg.appendChild(s('text', { x: tx + dx, y: ty + 4, 'text-anchor': anchor, 'font-size': 13.5, 'font-weight': 700, fill: color || C.ink }, text));
    if (sub) svg.appendChild(s('text', { x: tx + dx, y: ty + 20, 'text-anchor': anchor, 'font-size': 12, fill: C.ink3 }, sub));
  }
  function para(x, y, dx, dy, hgt) { return 'M' + x + ',' + y + ' L' + (x + dx) + ',' + (y - dy) + ' L' + (x + dx) + ',' + (y - dy + hgt) + ' L' + x + ',' + (y + hgt) + ' Z'; }

  /* ---------- View A: one cassette, exploded ---------- */
  function cassetteView() {
    var W = 940, H = 600, svg = U.svgRoot(W, H, { role: 'img', 'aria-label': 'Exploded cassette' });
    var arrow = U.markers(svg, [C.air, C.ink3]);
    svg.appendChild(s('text', { x: 20, y: 28, 'font-size': 15, 'font-weight': 700, fill: C.ink }, 'One cassette pulled apart (thickness exaggerated)'));
    var DX = 108, DY = 52, HH = 250, Y0 = 120;
    var layers = [{ id: 'airgap', t: 26 }, { id: 'face', t: 8 }, { id: 'pouch', t: 26 }, { id: 'plate', t: 14 }, { id: 'pouch', t: 26 }, { id: 'face', t: 8 }, { id: 'airgap', t: 26 }];
    layers.forEach(function (L, i) { L.x = 40 + i * 126; });
    layers.forEach(function (L) {
      var x = L.x, kids = [];
      var faceFill, edgeFill, stroke = '#8792a0';
      if (L.id === 'airgap') { faceFill = 'rgba(20,163,163,.08)'; edgeFill = 'rgba(20,163,163,.15)'; stroke = C.air; }
      else if (L.id === 'face') { faceFill = '#dfe3e8'; edgeFill = '#b9c0c8'; }
      else if (L.id === 'pouch') { faceFill = '#ffffff'; edgeFill = '#f3e3c2'; stroke = '#b9a27a'; }
      else { faceFill = '#cfe0fb'; edgeFill = C.cool; stroke = C.cool; }
      // thickness edge (front strip + top)
      kids.push(s('path', { d: 'M' + x + ',' + Y0 + ' L' + (x + L.t) + ',' + Y0 + ' L' + (x + L.t + DX) + ',' + (Y0 - DY) + ' L' + (x + DX) + ',' + (Y0 - DY) + ' Z', fill: edgeFill, stroke: stroke, 'stroke-width': 1.2, 'stroke-dasharray': L.id === 'airgap' ? '5 4' : null }));
      kids.push(s('rect', { x: x, y: Y0, width: L.t, height: HH, fill: edgeFill, stroke: stroke, 'stroke-width': 1.2, 'stroke-dasharray': L.id === 'airgap' ? '5 4' : null }));
      // big face (on the +x side)
      kids.push(s('path', { d: para(x + L.t, Y0, DX, DY, HH), fill: faceFill, stroke: stroke, 'stroke-width': 1.5, 'stroke-dasharray': L.id === 'airgap' ? '5 4' : null }));
      var fx = x + L.t;
      if (L.id === 'plate') {
        for (var i = 1; i < 20; i++) { var zz = i / 20; kids.push(s('line', { x1: fx + DX * zz, y1: Y0 - DY * zz + 12, x2: fx + DX * zz, y2: Y0 - DY * zz + HH - 12, stroke: '#7ea7ea', 'stroke-width': 1 })); }
        kids.push(s('rect', { x: fx + 4, y: Y0 - 2, width: DX - 8, height: 9, fill: C.warm, transform: 'skewY(' + (-Math.atan(DY / DX) * 180 / Math.PI) + ')', opacity: 0 }));
        kids.push(s('text', { x: fx + DX / 2, y: Y0 - DY / 2 + HH / 2, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: C.cool }, '20 lanes'));
      }
      if (L.id === 'face') {
        for (var f = 1; f < 9; f++) { var yy = Y0 + f * HH / 9; kids.push(s('line', { x1: fx + 3, y1: yy, x2: fx + DX - 3, y2: yy - DY, stroke: '#9aa3ad', 'stroke-width': 2 })); }
      }
      if (L.id === 'pouch') {
        kids.push(s('path', { d: para(fx + 8, Y0 + 8, DX - 16, DY - 7, HH - 16), fill: 'none', stroke: '#d8c49c', 'stroke-width': 1, 'stroke-dasharray': '3 3' }));
        kids.push(s('text', { x: fx + DX / 2, y: Y0 - DY / 2 + HH / 2 - 6, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#9a7a35' }, 'wax'));
        kids.push(s('text', { x: fx + DX / 2, y: Y0 - DY / 2 + HH / 2 + 10, 'text-anchor': 'middle', 'font-size': 11, fill: '#9a7a35' }, '187.5 g'));
      }
      if (L.id === 'airgap') {
        for (var a = 0; a < 3; a++) { var ay = Y0 + 60 + a * 60; kids.push(s('path', { d: 'M' + (fx + 14) + ',' + (ay - 6) + ' L' + (fx + DX - 16) + ',' + (ay - DY + 10), stroke: C.air, 'stroke-width': 3, fill: 'none', 'marker-end': arrow(C.air) })); }
      }
      svg.appendChild(part(L.id, kids));
      if (L.id === 'pouch') {
        // expansion lobe on the top edge
        var lx = x + L.t + DX * 0.35, ly = Y0 - DY * 0.35;
        svg.appendChild(part('lobe', [s('path', { d: 'M' + (lx - 22) + ',' + (ly + 10) + ' q22,-30 44,-18 l0,8 q-22,-10 -44,18 z', fill: '#fbe7bf', stroke: '#b9a27a', 'stroke-width': 1.5 })]));
      }
    });
    // labels
    var labs = [['Air gap 8 mm', 'night air flows along the fins', C.air], ['Aluminum face 0.5 mm', 'with 2 mm fins', C.ink2], ['Wax pouch 5.2 mm', 'RT28HC paraffin', '#9a7a35'], ['Water plate 2.6 mm', '0.8 skin + 1.0 channel + 0.8 skin', C.cool]];
    labs.forEach(function (lb, i) {
      var L = layers[i], ax = L.x + L.t / 2;
      label(svg, ax, Y0 + HH + 4, ax + 6, Y0 + HH + (i % 2 ? 62 : 30), lb[0], lb[1], lb[2]);
    });
    var lobeX = layers[2].x + 26 + DX * 0.35;
    label(svg, lobeX, Y0 - DY * 0.35 - 14, lobeX + 70, 44, 'Expansion lobe', '≥ 45 mL per pouch', '#9a7a35');
    svg.appendChild(s('text', { x: 930, y: 50, 'text-anchor': 'end', 'font-size': 12.5, fill: C.ink3 }, 'right half = mirror image'));
    // true-scale strip
    var segs = [['airgap', 8], ['face', 0.5], ['pouch', 5.2], ['plate', 0.8], ['plate', 1.0, 'w'], ['plate', 0.8], ['pouch', 5.2], ['face', 0.5], ['airgap', 8]];
    var sx = 120, sy = 500, scale = 700 / 30, xx = sx;
    svg.appendChild(s('text', { x: 20, y: sy - 14, 'font-size': 13.5, 'font-weight': 700, fill: C.ink }, 'True scale (mm), like drawing 05:'));
    segs.forEach(function (sg) {
      var w = sg[1] * scale, fill = { airgap: '#e8f6f6', face: '#c3c9d1', pouch: '#fff', plate: sg[2] ? '#8fb3f0' : '#9aa3ad' }[sg[0]];
      svg.appendChild(part(sg[0], [s('rect', { x: xx, y: sy, width: w, height: 44, fill: fill, stroke: '#8792a0', 'stroke-width': 0.8 })]));
      if (sg[1] >= 5) svg.appendChild(s('text', { x: xx + w / 2, y: sy + 27, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: C.ink2, 'pointer-events': 'none' }, sg[1] + ''));
      xx += w;
    });
    svg.appendChild(s('path', { d: 'M' + (sx + 8 * scale) + ',' + (sy + 54) + ' L' + (sx + 22 * scale) + ',' + (sy + 54), stroke: C.ink2, 'stroke-width': 1.5 }));
    svg.appendChild(s('text', { x: sx + 15 * scale, y: sy + 72, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.ink2 }, 'cassette ≈ 14.0 mm (0.5 + 5.2 + 2.6 + 5.2 + 0.5)'));
    svg.appendChild(s('text', { x: sx - 8, y: sy + 27, 'text-anchor': 'end', 'font-size': 12, fill: C.ink3 }, 'air'));
    return svg;
  }

  /* ---------- View B: plate stack front view (drawing 06) ---------- */
  function stackView() {
    var W = 940, H = 560, svg = U.svgRoot(W, H, { role: 'img', 'aria-label': 'Plate stack front view' });
    var arrow = U.markers(svg, [C.warm, C.cool, C.ink3]);
    svg.appendChild(s('text', { x: 20, y: 28, 'font-size': 15, 'font-weight': 700, fill: C.ink }, 'Front view of the plate stack (drawing 06, redrawn)'));
    var x0 = 80, scale = 780 / 184, gap = 8 * scale, cas = 14 * scale, top = 150, bot = 400;
    // housing walls
    svg.appendChild(part('housing', [s('rect', { x: x0 - 16, y: top - 60, width: 780 + 32, height: bot - top + 120, rx: 10, fill: 'none', stroke: C.neu, 'stroke-width': 3, 'stroke-dasharray': '10 6' })]));
    var xx = x0;
    for (var i = 0; i < 17; i++) {
      if (i % 2 === 0) {
        svg.appendChild(part('airgap', [s('rect', { x: xx, y: top, width: gap, height: bot - top, fill: '#e8f6f6', stroke: '#b5dede' }),
          s('circle', { cx: xx + gap / 2, cy: (top + bot) / 2 - 40, r: 8, fill: '#fff', stroke: C.air, 'stroke-width': 2 }), s('circle', { cx: xx + gap / 2, cy: (top + bot) / 2 - 40, r: 2.5, fill: C.air }),
          s('circle', { cx: xx + gap / 2, cy: (top + bot) / 2 + 40, r: 8, fill: '#fff', stroke: C.air, 'stroke-width': 2 }), s('circle', { cx: xx + gap / 2, cy: (top + bot) / 2 + 40, r: 2.5, fill: C.air })]));
        xx += gap;
      } else {
        var w = cas, core = 2.6 * scale;
        svg.appendChild(part('cassette', [
          s('rect', { x: xx, y: top + 10, width: w, height: bot - top - 20, fill: '#fff', stroke: '#b9a27a' }),
          s('rect', { x: xx + 1, y: top + 10, width: 0.5 * scale, height: bot - top - 20, fill: C.metal }),
          s('rect', { x: xx + w - 0.5 * scale - 1, y: top + 10, width: 0.5 * scale, height: bot - top - 20, fill: C.metal }),
          s('rect', { x: xx + w / 2 - core / 2, y: top - 8, width: core, height: bot - top + 16, fill: C.cool })]));
        xx += w;
      }
    }
    // headers
    svg.appendChild(part('headers', [s('rect', { x: x0, y: top - 44, width: 780, height: 22, rx: 6, fill: C.warm }),
      s('rect', { x: x0, y: bot + 22, width: 780, height: 22, rx: 6, fill: C.cool })]));
    for (var k = 0; k < 8; k++) {
      var cx = x0 + gap + k * (gap + cas) + cas / 2;
      svg.appendChild(s('line', { x1: cx, y1: top - 22, x2: cx, y2: top - 8, stroke: C.warm, 'stroke-width': 4 }));
      svg.appendChild(s('line', { x1: cx, y1: bot + 8, x2: cx, y2: bot + 22, stroke: C.cool, 'stroke-width': 4 }));
    }
    svg.appendChild(s('text', { x: x0 + 390, y: top - 29, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#fff', 'pointer-events': 'none' }, 'Supply header (12 mm bore) · one restrictor + bleed per plate'));
    svg.appendChild(s('text', { x: x0 + 390, y: bot + 37, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#fff', 'pointer-events': 'none' }, 'Return header'));
    // VR valve
    var vr = U.valveIcon(x0 + 810, top - 33, C.neu, '', false);
    svg.appendChild(part('valves', [s('path', { d: 'M' + (x0 + 780) + ',' + (top - 33) + ' L' + (x0 + 840) + ',' + (top - 33) + ' L' + (x0 + 840) + ',' + (bot + 33) + ' L' + (x0 + 780) + ',' + (bot + 33), stroke: C.neu, 'stroke-width': 2.5, fill: 'none', 'stroke-dasharray': '6 4' }), vr,
      s('text', { x: x0 + 846, y: (top + bot) / 2, 'font-size': 13, 'font-weight': 700, fill: C.neu }, 'VR'), s('text', { x: x0 + 846, y: (top + bot) / 2 + 16, 'font-size': 11.5, fill: C.neu }, 'swaps')]));
    // dimension
    svg.appendChild(s('path', { d: 'M' + x0 + ',' + (bot + 74) + ' L' + (x0 + 780) + ',' + (bot + 74), stroke: C.ink2, 'stroke-width': 1.5, 'marker-end': arrow(C.ink3), 'marker-start': null }));
    svg.appendChild(s('text', { x: x0 + 390, y: bot + 96, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: C.ink }, '8 cassettes × 14 mm + 9 air gaps × 8 mm = 184 mm'));
    svg.appendChild(s('text', { x: x0 + 390, y: bot + 116, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.ink3 }, '⊙ = night air flowing toward you through the gaps · water runs top → bottom inside the blue cores (VR can reverse it)'));
    svg.appendChild(s('text', { x: x0 - 12, y: top - 70, 'font-size': 12, fill: C.neu, 'font-weight': 700 }, 'insulated housing'));
    return svg;
  }

  /* ---------- View C: whole module, exploded (drawing 04) ---------- */
  function isoBox(x, y, w, d, hgt, fill, stroke, opts) {
    opts = opts || {};
    var dx = d * 0.6, dy = d * 0.35, g = [];
    g.push(s('path', { d: 'M' + x + ',' + y + ' l' + w + ',0 l' + dx + ',' + (-dy) + ' l' + (-w) + ',0 z', fill: opts.top || fill, stroke: stroke, 'stroke-width': 1.5 }));
    g.push(s('path', { d: 'M' + (x + w) + ',' + y + ' l' + dx + ',' + (-dy) + ' l0,' + hgt + ' l' + (-dx) + ',' + dy + ' z', fill: opts.side || fill, stroke: stroke, 'stroke-width': 1.5 }));
    g.push(s('rect', { x: x, y: y, width: w, height: hgt, fill: fill, stroke: stroke, 'stroke-width': 1.5 }));
    return g;
  }
  function moduleView() {
    var W = 940, H = 600, svg = U.svgRoot(W, H, { role: 'img', 'aria-label': 'Exploded module' });
    var arrow = U.markers(svg, [C.air, C.warm, C.cool]);
    svg.appendChild(s('text', { x: 20, y: 28, 'font-size': 15, 'font-weight': 700, fill: C.ink }, 'Whole desk module, exploded along the airflow (drawing 04, redrawn)'));
    var y = 250, hgt = 150;
    // air path arrow
    svg.appendChild(s('path', { d: 'M20,' + (y + 75) + ' L920,' + (y + 75), stroke: C.air, 'stroke-width': 10, opacity: 0.18 }));
    svg.appendChild(s('path', { d: 'M20,' + (y + 75) + ' L60,' + (y + 75), stroke: C.air, 'stroke-width': 4, 'marker-end': arrow(C.air) }));
    svg.appendChild(s('path', { d: 'M880,' + (y + 75) + ' L925,' + (y + 75), stroke: C.air, 'stroke-width': 4, 'marker-end': arrow(C.air) }));
    svg.appendChild(s('text', { x: 20, y: y + 100, 'font-size': 12, 'font-weight': 700, fill: C.air }, 'night air in'));
    svg.appendChild(s('text', { x: 925, y: y + 100, 'font-size': 12, 'font-weight': 700, fill: C.air, 'text-anchor': 'end' }, 'out'));
    // inlet damper + screen
    var g1 = isoBox(70, y, 34, 90, hgt, '#d7f0f0', C.air);
    for (var i = 1; i < 6; i++) g1.push(s('line', { x1: 72, y1: y + i * 25, x2: 102, y2: y + i * 25 - 10, stroke: C.air, 'stroke-width': 2 }));
    svg.appendChild(part('dampers', g1));
    // filter
    var g2 = isoBox(175, y, 26, 90, hgt, '#eef3f3', C.air);
    for (var j = 0; j < 7; j++) g2.push(s('path', { d: 'M' + (177 + j * 3.4) + ',' + (y + 4) + ' l2,' + (hgt - 8), stroke: '#9cc', 'stroke-width': 1 }));
    svg.appendChild(part('dampers', g2));
    // plate stack (8 cassettes)
    var stack = [];
    stack = stack.concat(isoBox(270, y, 200, 90, hgt, '#fbf6ec', '#b9a27a'));
    for (var k = 0; k < 8; k++) stack.push(s('rect', { x: 278 + k * 24, y: y + 8, width: 14, height: hgt - 16, fill: '#fff', stroke: '#b9a27a' }), s('rect', { x: 284 + k * 24, y: y + 4, width: 3, height: hgt - 8, fill: C.cool }));
    svg.appendChild(part('cassette', stack));
    // headers on top of stack
    svg.appendChild(part('headers', [s('rect', { x: 276, y: y - 18, width: 190, height: 9, rx: 4, fill: C.warm }), s('rect', { x: 276, y: y + hgt + 8, width: 190, height: 9, rx: 4, fill: C.cool })]));
    // fan
    var g4 = isoBox(545, y, 70, 90, hgt, '#e2f4f4', C.air);
    svg.appendChild(part('fan', g4.concat([U.fanIcon(580, y + 75, 26, C.air, false)])));
    // outlet damper
    var g5 = isoBox(690, y, 34, 90, hgt, '#d7f0f0', C.air);
    for (var m = 1; m < 6; m++) g5.push(s('line', { x1: 692, y1: y + m * 25, x2: 722, y2: y + m * 25 - 10, stroke: C.air, 'stroke-width': 2 }));
    svg.appendChild(part('dampers', g5));
    // housing (lid lifted) and catch pan
    var lid = isoBox(60, 120, 760, 110, 22, C.neuSoft, C.neu, { top: '#f6f0fd', side: '#e6d9f7' });
    svg.appendChild(part('housing', lid.concat([s('text', { x: 440, y: 136, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: C.neu, 'pointer-events': 'none' }, 'Insulated lid + housing 460 × 400 × 380 mm (25 mm mineral wool)')])));
    var pan = isoBox(60, 492, 760, 60, 12, '#eef0f3', '#8792a0');
    svg.appendChild(part('housing', pan.concat([s('text', { x: 440, y: 486, 'text-anchor': 'middle', 'font-size': 12.5, fill: C.ink2, 'pointer-events': 'none' }, 'stainless catch pan + leak strip under the whole core')])));
    // side items
    svg.appendChild(part('valves', [s('rect', { x: 200, y: 522, width: 170, height: 44, rx: 8, fill: C.neuSoft, stroke: C.neu, 'stroke-width': 2 }),
      U.pumpIcon(222, 544, C.neu), s('text', { x: 240, y: 540, 'font-size': 12.5, 'font-weight': 700, fill: C.neu }, 'Pump + valves'), s('text', { x: 240, y: 556, 'font-size': 11.5, fill: C.neu }, 'V1 V2 VB VR')]));
    svg.appendChild(part('buffer', [s('rect', { x: 390, y: 522, width: 170, height: 44, rx: 8, fill: '#e3ecfc', stroke: C.cool, 'stroke-width': 2 }), s('text', { x: 475, y: 549, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: C.cool }, 'Outlet buffer 250 mL')]));
    svg.appendChild(part('controller', [s('rect', { x: 580, y: 522, width: 170, height: 44, rx: 8, fill: C.neuSoft, stroke: C.neu, 'stroke-width': 2 }), s('text', { x: 665, y: 549, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, fill: C.neu }, 'Controller + sensors')]));
    // captions under components
    [['Inlet damper', 'screen', 95], ['Filter', 'pull-out', 195], ['Plate stack', '8 cassettes, 184 mm', 370], ['Draw-through fan', '45 m³/h · ~1.75 W', 590], ['Outlet damper', 'backdraft seal', 710]].forEach(function (c, i) {
      var ty = i % 2 ? 228 : 222;
      svg.appendChild(s('text', { x: c[2], y: y + hgt + 26, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: C.ink }, c[0]));
      svg.appendChild(s('text', { x: c[2], y: y + hgt + 42, 'text-anchor': 'middle', 'font-size': 11.5, fill: C.ink3 }, c[1]));
    });
    svg.appendChild(s('text', { x: 20, y: 592, 'font-size': 12, fill: C.ink3 }, 'Field version: same idea at 1 × 1 m cassettes, 100 per rack (2,550 × 1,150 × 1,600 mm), 4.5 m² of floor per rack with aisles.'));
    return svg;
  }

  function render() {
    var el = document.getElementById('inside-diagram');
    el.innerHTML = '';
    var svg = view === 'cassette' ? cassetteView() : view === 'stack' ? stackView() : moduleView();
    if (selected) svg.classList.add('dimmed');
    svg.addEventListener('click', function () { select(null); });
    el.appendChild(svg);
  }
  function select(id) { selected = id; render(); info(id); }

  Screens.inside = {
    init: function () {
      U.seg('inside-view', function (v) { view = v; selected = null; render(); info(null); });
      render(); info(null);
    }
  };
})();
