/* Shared helpers: colors, DOM/SVG builders, a tiny chart library, segmented controls. */
(function () {
  'use strict';
  var C = {
    warm: '#d93a3a', cool: '#2563d9', air: '#14a3a3', waxSolid: '#ffffff', wax: '#f2a516',
    neu: '#8b3fd9', neuSoft: '#efe5fb', ex: '#9aa3ad', exSoft: '#e8ebee', exDark: '#6b7480',
    ink: '#17212b', ink2: '#4a5563', ink3: '#7b8592', line: '#d9dee4', metal: '#c3c9d1',
    good: '#1f8a4c', bad: '#c62828', warn: '#b26a00', mid: '#cfd3d8'
  };
  var SVGNS = 'http://www.w3.org/2000/svg';

  function setAttrs(node, attrs) {
    if (!attrs) return node;
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
    return node;
  }
  function append(node, kids) {
    kids.forEach(function (k) {
      if (k === null || k === undefined || k === false) return;
      if (Array.isArray(k)) append(node, k);
      else if (typeof k === 'string' || typeof k === 'number') node.appendChild(document.createTextNode(String(k)));
      else node.appendChild(k);
    });
    return node;
  }
  function h(tag, attrs) { return append(setAttrs(document.createElement(tag), attrs), [].slice.call(arguments, 2)); }
  function s(tag, attrs) { return append(setAttrs(document.createElementNS(SVGNS, tag), attrs), [].slice.call(arguments, 2)); }
  function svgRoot(w, hgt, extra) { return s('svg', Object.assign({ viewBox: '0 0 ' + w + ' ' + hgt, xmlns: SVGNS }, extra || {})); }

  /* arrow marker defs keyed by color */
  function markers(svg, colors) {
    var defs = s('defs');
    colors.forEach(function (c) {
      defs.appendChild(s('marker', { id: 'arr-' + c.replace('#', ''), markerWidth: 8, markerHeight: 8, refX: 6.5, refY: 4, orient: 'auto', markerUnits: 'userSpaceOnUse' },
        s('path', { d: 'M0,0 L8,4 L0,8 Z', fill: c })));
    });
    svg.appendChild(defs);
    return function (c) { return 'url(#arr-' + c.replace('#', '') + ')'; };
  }

  /* colors */
  function hex2rgb(x) { x = x.replace('#', ''); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)]; }
  function mix(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    var A = hex2rgb(a), B = hex2rgb(b);
    return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')';
  }
  function waxColor(f) { return mix('#ffffff', C.wax, f); }
  /* water: blue (cool) -> neutral -> red (warm); never passes through purple */
  function waterColor(T, lo, hi) {
    lo = lo === undefined ? 29.5 : lo; hi = hi === undefined ? 38 : hi;
    var t = (T - lo) / (hi - lo);
    return t < 0.5 ? mix(C.cool, '#c8ccd2', t * 2) : mix('#c8ccd2', C.warm, (t - 0.5) * 2);
  }

  function fmt(x, d) { return (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toFixed(d || 0); }

  /* ---------- tiny chart library ---------- */
  function chart(opts) {
    var W = opts.width || 760, H = opts.height || 260;
    var m = Object.assign({ l: 52, r: 18, t: 14, b: 36 }, opts.margin || {});
    var svg = svgRoot(W, H, { class: 'chart-svg', role: 'img', 'aria-label': opts.label || 'chart' });
    var x0 = opts.x.min, x1 = opts.x.max, y0 = opts.y.min, y1 = opts.y.max;
    function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); }
    function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
    var g = s('g');
    (opts.bands || []).forEach(function (b) {
      g.appendChild(s('rect', { x: X(b.x0), y: m.t, width: Math.max(0, X(b.x1) - X(b.x0)), height: H - m.t - m.b, fill: b.fill, opacity: b.opacity || 1 }));
      if (b.label) g.appendChild(s('text', { x: (X(b.x0) + X(b.x1)) / 2, y: m.t + 13, 'text-anchor': 'middle', 'font-size': 11.5, fill: b.color || C.ink3, 'font-weight': 600 }, b.label));
    });
    var grid = s('g', { class: 'grid' }), axis = s('g', { class: 'axis' });
    (opts.y.ticks || []).forEach(function (t) {
      grid.appendChild(s('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t) }));
      axis.appendChild(s('text', { x: m.l - 7, y: Y(t) + 4, 'text-anchor': 'end' }, opts.y.fmt ? opts.y.fmt(t) : String(t)));
    });
    (opts.x.ticks || []).forEach(function (t) {
      axis.appendChild(s('line', { x1: X(t), x2: X(t), y1: H - m.b, y2: H - m.b + 4 }));
      axis.appendChild(s('text', { x: X(t), y: H - m.b + 17, 'text-anchor': 'middle' }, opts.x.fmt ? opts.x.fmt(t) : String(t)));
    });
    axis.appendChild(s('line', { x1: m.l, x2: W - m.r, y1: H - m.b, y2: H - m.b }));
    if (opts.y.label) axis.appendChild(s('text', { x: 14, y: (m.t + H - m.b) / 2, transform: 'rotate(-90 14 ' + (m.t + H - m.b) / 2 + ')', 'text-anchor': 'middle', 'font-weight': 600 }, opts.y.label));
    if (opts.x.label) axis.appendChild(s('text', { x: (m.l + W - m.r) / 2, y: H - 3, 'text-anchor': 'middle', 'font-weight': 600 }, opts.x.label));
    g.appendChild(grid); g.appendChild(axis);
    (opts.areas || []).forEach(function (a) {
      var pts = a.points.map(function (p) { return X(p[0]) + ',' + Y(p[1]); });
      var base = a.base === undefined ? y0 : a.base;
      g.appendChild(s('path', { d: 'M' + X(a.points[0][0]) + ',' + Y(base) + ' L' + pts.join(' L') + ' L' + X(a.points[a.points.length - 1][0]) + ',' + Y(base) + ' Z', fill: a.fill, opacity: a.opacity || 0.35 }));
    });
    (opts.bars || []).forEach(function (b) {
      var top = Y(Math.max(b.y, y0)), bot = Y(b.y0 === undefined ? y0 : b.y0);
      g.appendChild(s('rect', { x: X(b.x) - b.w / 2, y: Math.min(top, bot), width: b.w, height: Math.abs(bot - top), fill: b.color, rx: 2 }));
    });
    (opts.hlines || []).forEach(function (l) {
      g.appendChild(s('line', { x1: m.l, x2: W - m.r, y1: Y(l.y), y2: Y(l.y), stroke: l.color, 'stroke-width': l.width || 2, 'stroke-dasharray': l.dash || '6 4' }));
      if (l.label) g.appendChild(s('text', { x: l.left ? m.l + 6 : W - m.r - 4, y: Y(l.y) - 5, 'text-anchor': l.left ? 'start' : 'end', 'font-size': 12, 'font-weight': 700, fill: l.color }, l.label));
    });
    (opts.series || []).forEach(function (se) {
      var segs = [[]];
      se.points.forEach(function (p) { if (p[1] === null || p[1] === undefined) { segs.push([]); } else segs[segs.length - 1].push(X(p[0]) + ',' + Y(Math.max(y0, Math.min(y1, p[1])))); });
      segs.forEach(function (pts) {
        if (pts.length < 2) return;
        g.appendChild(s('polyline', { points: pts.join(' '), fill: 'none', stroke: se.color, 'stroke-width': se.width || 2.5, 'stroke-dasharray': se.dash || null, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      });
      (se.dots ? se.points : []).forEach(function (p) { if (p[1] !== null) g.appendChild(s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 3, fill: se.color })); });
    });
    (opts.texts || []).forEach(function (t) {
      g.appendChild(s('text', { x: X(t.x), y: Y(t.y), 'text-anchor': t.anchor || 'middle', 'font-size': t.size || 12, fill: t.color || C.ink2, 'font-weight': t.weight || 600 }, t.text));
    });
    svg.appendChild(g);
    if (opts.legend) {
      var lg = s('g'), lx = m.l + 6;
      opts.legend.forEach(function (it) {
        lg.appendChild(s('line', { x1: lx, x2: lx + 20, y1: m.t + 4, y2: m.t + 4, stroke: it.color, 'stroke-width': 3, 'stroke-dasharray': it.dash || null }));
        var tx = s('text', { x: lx + 25, y: m.t + 8, 'font-size': 12, fill: C.ink2 }, it.label);
        lg.appendChild(tx);
        lx += 32 + it.label.length * 6.4;
      });
      svg.appendChild(lg);
    }
    svg.X = X; svg.Y = Y; svg.W = W; svg.H = H; svg.m = m;
    if (opts.hover) addHover(svg, opts);
    return svg;
  }

  function addHover(svg, opts) {
    var X = svg.X, m = svg.m, H = svg.H, W = svg.W;
    var line = s('line', { y1: m.t, y2: H - m.b, stroke: C.ink3, 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' });
    var box = s('g', { visibility: 'hidden' });
    var bg = s('rect', { rx: 5, fill: '#fff', stroke: C.line });
    var txt = s('text', { 'font-size': 12, fill: C.ink });
    box.appendChild(bg); box.appendChild(txt);
    svg.appendChild(line); svg.appendChild(box);
    var hit = s('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' });
    svg.appendChild(hit);
    hit.addEventListener('mousemove', function (e) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var loc = pt.matrixTransform(svg.getScreenCTM().inverse());
      var xv = opts.x.min + (loc.x - m.l) / (W - m.l - m.r) * (opts.x.max - opts.x.min);
      var lines = opts.hover(xv);
      if (!lines) return;
      line.setAttribute('x1', X(xv)); line.setAttribute('x2', X(xv));
      while (txt.firstChild) txt.removeChild(txt.firstChild);
      lines.forEach(function (l, i) { txt.appendChild(s('tspan', { x: 0, dy: i ? 16 : 0, fill: l.color || C.ink, 'font-weight': i ? 500 : 700 }, l.text || l)); });
      var bw = 12 + Math.max.apply(null, lines.map(function (l) { return (l.text || l).length; })) * 6.6, bh = 10 + lines.length * 16;
      var bx = X(xv) + 10; if (bx + bw > W - m.r) bx = X(xv) - 10 - bw;
      bg.setAttribute('width', bw); bg.setAttribute('height', bh);
      box.setAttribute('transform', 'translate(' + bx + ',' + (m.t + 6) + ')');
      txt.setAttribute('transform', 'translate(7,17)');
      line.setAttribute('visibility', 'visible'); box.setAttribute('visibility', 'visible');
    });
    hit.addEventListener('mouseleave', function () { line.setAttribute('visibility', 'hidden'); box.setAttribute('visibility', 'hidden'); });
  }

  /* segmented control: calls cb(value) on change, returns setter */
  function seg(id, cb) {
    var root = document.getElementById(id);
    var btns = [].slice.call(root.querySelectorAll('button'));
    function set(v, silent) {
      btns.forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
      if (!silent) cb(v);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.dataset.v); }); });
    return set;
  }

  /* fan glyph */
  function fanIcon(cx, cy, r, color, spinning) {
    var g = s('g', { transform: 'translate(' + cx + ',' + cy + ')' });
    g.appendChild(s('circle', { r: r, fill: '#fff', stroke: color, 'stroke-width': 2 }));
    var blades = s('g', { class: spinning ? 'spin' : '' });
    for (var i = 0; i < 3; i++) blades.appendChild(s('path', { d: 'M0,0 C' + r * 0.2 + ',' + (-r * 0.35) + ' ' + r * 0.25 + ',' + (-r * 0.75) + ' 0,' + (-r * 0.8) + ' C' + (-r * 0.25) + ',' + (-r * 0.6) + ' ' + (-r * 0.15) + ',' + (-r * 0.3) + ' 0,0Z', fill: color, transform: 'rotate(' + i * 120 + ')' }));
    g.appendChild(blades);
    g.appendChild(s('circle', { r: r * 0.14, fill: color }));
    return g;
  }
  /* bow-tie valve glyph */
  function valveIcon(cx, cy, color, label, vertical, labelPos) {
    var g = s('g', { transform: 'translate(' + cx + ',' + cy + ')' + (vertical ? ' rotate(90)' : '') });
    g.appendChild(s('path', { d: 'M-9,-7 L9,7 L9,-7 L-9,7 Z', fill: '#fff', stroke: color, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    var out = s('g', null, g);
    if (label) {
      var p = labelPos || [0, -13];
      out.appendChild(s('text', { x: cx + p[0], y: cy + p[1], 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: color }, label));
    }
    return out;
  }
  function pumpIcon(cx, cy, color, label) {
    var g = s('g');
    g.appendChild(s('circle', { cx: cx, cy: cy, r: 11, fill: '#fff', stroke: color, 'stroke-width': 2.2 }));
    g.appendChild(s('path', { d: 'M' + (cx - 5) + ',' + (cy - 6) + ' L' + (cx + 7) + ',' + cy + ' L' + (cx - 5) + ',' + (cy + 6) + ' Z', fill: color }));
    if (label) g.appendChild(s('text', { x: cx, y: cy - 16, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: color }, label));
    return g;
  }

  window.UI = { C: C, h: h, s: s, svgRoot: svgRoot, markers: markers, mix: mix, waxColor: waxColor, waterColor: waterColor, fmt: fmt, chart: chart, seg: seg, fanIcon: fanIcon, valveIcon: valveIcon, pumpIcon: pumpIcon };
  window.Screens = {};
})();
