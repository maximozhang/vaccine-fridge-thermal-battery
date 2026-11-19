/* Screen 4 — Does it work? Live discharge + night-recharge model with sliders, and a check against Python. */
(function () {
  'use strict';
  var U = UI, C = U.C, s = U.s, h = U.h;
  var st = { mass: 3, plates: 8, latent: 180, reverse: true, melt: 28, station: 'WMC' };
  var pending = false;

  /* Python's printed output (check_design.py, run 2026-11-19) and the report's tables */
  var PY = {
    dis: [{ rev: false, lat: 180000, min: 91.42421151889434, peak: 32.33169888582855, wh: 99.75853633044511, rep: [91.4, 32.33] },
          { rev: true, lat: 180000, min: 100.0000012375769, peak: 31.79999992327023, wh: 100.00179343004135, rep: [100.0, 31.80] },
          { rev: true, lat: 160000, min: 84.15917712555837, peak: 32.78213101821538, wh: 98.70620426294713, rep: [84.2, 32.78] }],
    depth: 4.932617187500001,
    nights: { WMC: { avail: [475, 276, 29, 339, 389], morning: [120, 120, 39, 120, 120], short: [0, 0, 0, 71, 0] },
              PHX: { avail: [0, 0, 0, 0, 0], morning: [10, 0, 0, 0, 0], short: [0, 100, 110, 110, 110] } }
  };

  function depth() { return Model.depthFrom(st.mass, st.plates); }
  function ctl(id, label, min, max, step, val, fmt, help, linked) {
    return '<div class="ctl' + (linked ? ' linked' : '') + '"><label for="' + id + '">' + label + ' <output id="' + id + '-o">' + fmt(val) + '</output></label>' +
      '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '">' + (help ? '<div class="help">' + help + '</div>' : '') + '</div>';
  }

  /* ---------------- discharge ---------------- */
  function buildDischargeControls() {
    var el = document.getElementById('dis-controls');
    el.innerHTML =
      '<div><div class="small-note" style="margin-bottom:6px"><b>Presets</b></div><div class="presets">' +
      '<button class="btn" data-p="base">Report design</button><button class="btn" data-p="oneway">One direction</button>' +
      '<button class="btn" data-p="lat160">160 kJ/kg</button><button class="btn" data-p="ten">10 plates (report\'s fallback)</button></div></div>' +
      ctl('d-mass', 'Wax mass', 2, 5, 0.05, st.mass, function (v) { return (+v).toFixed(2) + ' kg'; }, null, true) +
      ctl('d-plates', 'Plate count', 4, 14, 1, st.plates, function (v) { return v; }, null, true) +
      ctl('d-depth', 'Wax thickness (melted, per side)', 2.5, 8, 0.01, depth() * 1000, function (v) { return (+v).toFixed(2) + ' mm'; },
        'These three are linked: mass = plates × 0.1 m² of face × thickness × 770 kg/m³. Moving thickness changes the mass.', true) +
      ctl('d-latent', 'Latent heat (melting energy)', 140, 250, 5, st.latent, function (v) { return v + ' kJ/kg'; }, 'Design value 180; measured paraffin 233–252; 160 shows a pessimistic batch.') +
      ctl('d-melt', 'Melt temperature (peak)', 25, 31, 0.5, st.melt, function (v) { return (+v).toFixed(1) + ' °C'; }, 'RT28HC peaks at 28 °C. The model melts the wax at this value + 1 °C (29 °C in the report).') +
      '<label class="switch"><input type="checkbox" id="d-rev"' + (st.reverse ? ' checked' : '') + '> Flip water direction every 10 min</label>' +
      '<div class="small-note">Fixed, as in the report: 38 °C inlet, 100 W load for 1 h, 80% of the wax and face takes part, 5 W heat leak through the housing.</div>';
    function sync() {
      document.getElementById('d-mass').value = st.mass; document.getElementById('d-mass-o').textContent = st.mass.toFixed(2) + ' kg';
      document.getElementById('d-plates').value = st.plates; document.getElementById('d-plates-o').textContent = st.plates;
      document.getElementById('d-depth').value = depth() * 1000; document.getElementById('d-depth-o').textContent = (depth() * 1000).toFixed(2) + ' mm';
      document.getElementById('d-latent').value = st.latent; document.getElementById('d-latent-o').textContent = st.latent + ' kJ/kg';
      document.getElementById('d-melt').value = st.melt; document.getElementById('d-melt-o').textContent = st.melt.toFixed(1) + ' °C';
      document.getElementById('d-rev').checked = st.reverse;
    }
    el.querySelector('#d-mass').addEventListener('input', function (e) { st.mass = +e.target.value; sync(); schedule(); });
    el.querySelector('#d-plates').addEventListener('input', function (e) { st.plates = +e.target.value; sync(); schedule(); });
    el.querySelector('#d-depth').addEventListener('input', function (e) { st.mass = Math.round(Model.massFrom(+e.target.value / 1000, st.plates) * 1000) / 1000; sync(); document.getElementById('d-depth-o').textContent = (+e.target.value).toFixed(2) + ' mm'; schedule(); });
    el.querySelector('#d-latent').addEventListener('input', function (e) { st.latent = +e.target.value; sync(); schedule(); });
    el.querySelector('#d-melt').addEventListener('input', function (e) { st.melt = +e.target.value; sync(); schedule(); });
    el.querySelector('#d-rev').addEventListener('change', function (e) { st.reverse = e.target.checked; schedule(); });
    el.querySelectorAll('[data-p]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.p;
        st.mass = 3; st.plates = 8; st.latent = 180; st.reverse = true; st.melt = 28;
        if (p === 'oneway') st.reverse = false;
        if (p === 'lat160') st.latent = 160;
        if (p === 'ten') st.plates = 10;
        sync(); schedule();
      });
    });
    Screens.works._syncDis = sync;
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; renderDischarge(); if (!document.getElementById('works-recharge').hidden) renderRecharge(); });
  }

  function renderDischarge() {
    var opts = { mass: st.mass, depth: depth(), latent: st.latent * 1000, reverse: st.reverse, boundary: st.melt + 1 };
    var r = Model.discharge(Object.assign({ record: true }, opts));
    var alt = Model.discharge(Object.assign({}, opts, { reverse: !st.reverse }));
    var pass = r.minPower >= 99.999;
    var usable = st.mass * 0.8 * st.latent * 1000 / 3600;
    var dmm = depth() * 1000;
    var why;
    if (pass) why = 'Holds 100 W for the full hour with the outlet at 31.8 °C, under the 32 °C limit.';
    else if (usable < 105) why = 'Not enough wax: ' + U.fmt(usable, 0) + ' Wh usable, but the hour needs 105 Wh (100 W + 5 W housing leak).';
    else if (usable < 112) why = 'Barely enough melting energy (' + U.fmt(usable, 0) + ' Wh for a 105 Wh hour): the last solid wax runs out before the hour ends. Controls can\'t fix this.';
    else if (!st.reverse && alt.minPower >= 99.999) why = 'One-way flow: the inlet end melts out first while the far end stays solid. Flipping the water direction fixes it here.';
    else if (dmm > 4.9) why = 'Wax too thick: late in the hour heat has to cross ' + U.fmt(dmm, 1) + ' mm of melted wax, a poor conductor.';
    else if (dmm < 4.5) why = 'Thin wax over a big area: the ends of the plate melt out completely and stop absorbing. The model is sensitive here, so a coupon test should check it.';
    else why = 'Falls just short late in the hour.';
    var v = document.getElementById('dis-verdict');
    v.className = 'verdict ' + (pass ? 'pass' : 'fail');
    v.innerHTML = '<div class="badge">' + (pass ? '✓ PASSES' : '✗ FAILS') + '</div><div style="max-width:420px">' + why + '</div>' +
      '<div class="stats"><div class="stat"><b>' + U.fmt(r.minPower, 1) + ' W</b><span>lowest power (need 100)</span></div>' +
      '<div class="stat"><b style="color:' + (r.peakOutlet >= 32 ? C.bad : C.cool) + '">' + U.fmt(r.peakOutlet, 2) + ' °C</b><span>hottest outlet</span></div>' +
      '<div class="stat"><b>' + U.fmt(usable, 0) + ' Wh</b><span>usable stored</span></div></div>';

    var outlet = r.series.map(function (p) { return [p.t / 60, p.outlet]; });
    var plate = r.series.map(function (p) { return [p.t / 60, p.plateOut]; });
    var bands = st.reverse ? [10, 30, 50].map(function (m) { return { x0: m, x1: m + 10, fill: '#f3f0f9' }; }) : [];
    var ch = U.chart({ width: 820, height: 270, x: { min: 0, max: 60, ticks: [0, 10, 20, 30, 40, 50, 60], label: 'minutes into the hot hour' },
      y: { min: 28, max: 35, ticks: [28, 29, 30, 31, 32, 33, 34, 35], fmt: function (t) { return t + '°'; }, label: 'water temperature °C' },
      bands: bands,
      hlines: [{ y: 32, color: C.bad, label: '32 °C limit', dash: '7 4' }, { y: 31.8, color: C.cool, width: 1.2, dash: '2 3', label: '31.8 target', left: true }],
      series: [{ points: plate, color: '#7ea7ea', width: 1.8, dash: '5 3' }, { points: outlet, color: C.cool, width: 3 }],
      legend: [{ label: 'delivered (after bypass blend)', color: C.cool }, { label: 'leaving the plates', color: '#7ea7ea', dash: '5 3' }].concat(st.reverse ? [{ label: 'shaded = flow reversed', color: '#d9cfee' }] : []),
      hover: function (x) {
        var i = Math.max(0, Math.min(r.series.length - 1, Math.round(x * 3))), p = r.series[i];
        return [Math.floor(p.t / 60) + ' min ' + (p.t % 60) + ' s', { text: 'delivered ' + U.fmt(p.outlet, 2) + ' °C', color: C.cool }, { text: 'plates ' + U.fmt(p.plateOut, 2) + ' °C', color: '#5b86d0' }, 'power ' + U.fmt(p.power, 1) + ' W'];
      }
    });
    var c = document.getElementById('dis-chart'); c.innerHTML = '';
    c.appendChild(h('div', { class: 'chart-title' }, 'Outlet temperature over the hour'));
    c.appendChild(h('div', { class: 'chart chart-wrap' }, ch));
    var note = 'With flow reversal ' + (st.reverse ? 'off' : 'on') + ' instead: lowest power ' + U.fmt(alt.minPower, 1) + ' W.';
    if (st.plates === 10 && Math.abs(st.mass - 3) < 0.01 && st.reverse && !pass) note += ' <b>Worth flagging:</b> the report\'s fallback (10 plates, same 3 kg) passes in its own model only <i>without</i> reversal.';
    c.appendChild(h('div', { class: 'callout info', html: note }));
    renderHeat(r);
  }

  function renderHeat(r) {
    var el = document.getElementById('dis-heat'); el.innerHTML = '';
    el.appendChild(h('div', { class: 'chart-title' }, 'Where the wax is melted (each column = 1 minute, each row = one slice along the plate)'));
    el.appendChild(h('div', { class: 'chart-sub' }, 'White = solid, amber = melted. With reversal, both ends melt and the middle melts last.'));
    var W = 820, H = 190, ml = 52, mr = 18, mt = 6, mb = 30;
    var svg = U.svgRoot(W, H);
    var cols = r.melt.length, rows = 40, cw = (W - ml - mr) / cols, rh = (H - mt - mb) / rows;
    var canvas = document.createElement('canvas');
    canvas.width = cols; canvas.height = rows;
    var ctx = canvas.getContext('2d');
    for (var c = 0; c < cols; c++) for (var k = 0; k < rows; k++) { ctx.fillStyle = U.waxColor(r.melt[c][k]); ctx.fillRect(c, k, 1, 1); }
    svg.appendChild(s('image', { href: canvas.toDataURL(), x: ml, y: mt, width: W - ml - mr, height: H - mt - mb, preserveAspectRatio: 'none', style: 'image-rendering:pixelated' }));
    svg.appendChild(s('rect', { x: ml, y: mt, width: W - ml - mr, height: H - mt - mb, fill: 'none', stroke: C.line }));
    [0, 10, 20, 30, 40, 50, 60].forEach(function (m) { svg.appendChild(s('text', { x: ml + m / 60 * (W - ml - mr), y: H - mb + 17, 'text-anchor': 'middle', 'font-size': 12, fill: C.ink3 }, m)); });
    svg.appendChild(s('text', { x: ml - 6, y: mt + 12, 'text-anchor': 'end', 'font-size': 11.5, fill: C.ink3 }, 'end A'));
    svg.appendChild(s('text', { x: ml - 6, y: H - mb - 2, 'text-anchor': 'end', 'font-size': 11.5, fill: C.ink3 }, 'end B'));
    svg.appendChild(s('text', { x: (W + ml) / 2, y: H - 2, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: C.ink3 }, 'minutes (water enters at end A first' + (st.reverse ? ', then swaps every 10 min)' : ')')));
    el.appendChild(h('div', { class: 'chart' }, svg));
  }

  /* ---------------- recharge ---------------- */
  function buildRechargeControls() {
    var el = document.getElementById('rec-controls');
    el.innerHTML =
      '<div><div class="small-note" style="margin-bottom:6px"><b>Weather station</b></div><div class="seg" id="r-station"><button data-v="WMC" class="on">Winnemucca, Nevada</button><button data-v="PHX">Phoenix</button></div></div>' +
      ctl('r-melt', 'Melt temperature (peak)', 24, 34, 0.5, st.melt, function (v) { return (+v).toFixed(1) + ' °C'; }, 'Recharge threshold = melt − 2 °C (26 °C in the report). Warmer wax refreezes on warmer nights, but makes the afternoon harder.') +
      '<div id="r-dis-check"></div>' +
      '<div class="small-note">The report\'s model: each hour the air can pull out 5.54 × (threshold − air) − 2 Wh. The battery starts full (120 Wh) and the plant takes 110 Wh each afternoon.<br><br>Data: hourly airport observations, five heat-wave nights, July 21–25, 2023, 20:00–06:00 local time. One Phoenix hour is missing and gets zero credit.</div>';
    U.seg('r-station', function (v) { st.station = v; renderRecharge(); });
    el.querySelector('#r-melt').addEventListener('input', function (e) {
      st.melt = +e.target.value; document.getElementById('r-melt-o').textContent = st.melt.toFixed(1) + ' °C';
      if (Screens.works._syncDis) Screens.works._syncDis();
      renderRecharge(); renderDischarge();
    });
  }

  function renderRecharge() {
    document.getElementById('r-melt').value = st.melt; document.getElementById('r-melt-o').textContent = st.melt.toFixed(1) + ' °C';
    var thr = st.melt - 2;
    var rec = Model.recharge(st.station, { endpoint: thr });
    var nights = rec.nights;
    // discharge consequence
    var dc = Model.discharge({ mass: st.mass, depth: depth(), latent: st.latent * 1000, reverse: st.reverse, boundary: st.melt + 1 });
    var dok = dc.minPower >= 99.999;
    document.getElementById('r-dis-check').innerHTML = '<div class="verdict ' + (dok ? 'pass' : 'fail') + '" style="font-size:13.5px;padding:8px 10px"><div><b>Afternoon at ' + st.melt.toFixed(1) + ' °C wax:</b> ' +
      (dok ? '✓ still holds 100 W with the current plates (' + st.plates + ').' : '✗ drops to ' + U.fmt(dc.minPower, 1) + ' W with ' + st.plates + ' plates. Warmer wax leaves less temperature difference to cool the water.') + '</div></div>';

    var full = nights.filter(function (n) { return n.morning >= 119.999; }).length;
    var shortTotal = nights.reduce(function (a, n) { return a + n.shortage; }, 0);
    var nextShort = nights.map(function (n, i) { return Math.max(0, 110 - n.morning); });
    var v = document.getElementById('rec-verdict');
    var cls = full === 5 ? 'pass' : full >= 3 ? 'mid' : 'fail';
    v.className = 'verdict ' + cls;
    v.innerHTML = '<div class="badge">' + full + ' of 5</div><div>mornings start <b>full</b>' + (full < 5 ? '. Next-day shortfall over the heat wave: <b>' + U.fmt(nextShort.reduce(function (a, b) { return a + b; }, 0), 0) + ' Wh</b>' : '') + '.</div>' +
      '<div class="stats"><div class="stat"><b>' + thr.toFixed(1) + ' °C</b><span>recharge threshold</span></div><div class="stat"><b>' + U.fmt(Math.min.apply(null, nights.map(function (n) { return Math.min.apply(null, n.hours.filter(function (x) { return x.temp !== null; }).map(function (x) { return x.temp; })); })), 1) + ' °C</b><span>coldest hour</span></div></div>';

    // temperature chart: 5 nights side by side
    var series = [], areas = [], texts = [], bars = [];
    nights.forEach(function (n, i) {
      var pts = n.hours.map(function (x, k) { return [i * 11 + k + 0.5, x.temp]; });
      series.push({ points: pts, color: C.ink2, width: 2.5, dots: true });
      n.hours.forEach(function (x, k) { if (x.temp !== null && x.temp < thr) bars.push({ x: i * 11 + k + 0.5, w: 15, y: thr, y0: x.temp, color: 'rgba(20,163,163,.28)' }); });
      texts.push({ x: i * 11 + 5, y: 44.2, text: 'Night of Jul ' + n.day, color: C.ink2, size: 12.5 });
    });
    var lo = st.station === 'PHX' ? 24 : 8;
    var ch = U.chart({ width: 860, height: 270, margin: { l: 52, r: 18, t: 22, b: 30 }, x: { min: 0, max: 54, ticks: [0, 11, 22, 33, 44].map(function (x) { return x + 0.5; }), fmt: function () { return '20:00'; } },
      y: { min: lo, max: 46, ticks: st.station === 'PHX' ? [24, 28, 32, 36, 40, 44] : [8, 14, 20, 26, 32, 38, 44], fmt: function (t) { return t + '°'; }, label: 'night air °C' },
      bars: bars, series: series, texts: texts,
      hlines: [{ y: thr, color: C.air, label: thr.toFixed(1) + ' °C threshold: below this line the wax can refreeze', left: true, width: 2.5 }],
      hover: function (x) {
        var i = Math.floor(x / 11), k = Math.floor(x - i * 11); if (i < 0 || i > 4 || k > 9) return null;
        var hr = nights[i].hours[k];
        return [hr.local.replace('T', ' ') + ':00', hr.temp === null ? 'no observation' : 'air ' + hr.temp + ' °C', { text: 'recovers ' + U.fmt(hr.q, 1) + ' Wh', color: C.air }];
      }
    });
    var el = document.getElementById('rec-chart'); el.innerHTML = '';
    el.appendChild(h('div', { class: 'chart-title' }, 'Night air temperature, hour by hour (teal = cold enough to recharge)'));
    el.appendChild(h('div', { class: 'chart' }, ch));

    // inventory sawtooth
    var inv = [];
    nights.forEach(function (n, i) {
      inv.push([i * 11 - 0.6, n.dayStartInventory]);
      var lvl = n.dayStartInventory - n.supplied; inv.push([i * 11, lvl]);
      n.hours.forEach(function (x, k) { lvl = Math.min(120, lvl + x.q); inv.push([i * 11 + k + 1, lvl]); });
    });
    var ch2 = U.chart({ width: 860, height: 170, margin: { l: 52, r: 18, t: 18, b: 22 }, x: { min: 0, max: 54, ticks: [] }, y: { min: 0, max: 130, ticks: [0, 60, 120], label: 'Wh' },
      areas: [{ points: inv, fill: C.neu, opacity: 0.12 }], series: [{ points: inv, color: C.neu, width: 2.5 }],
      hlines: [{ y: 110, color: C.warm, width: 1.4, dash: '4 3', label: '110 Wh needed each afternoon', left: true }],
      texts: nights.map(function (n, i) { return { x: i * 11 - 0.6, y: 126, text: '☀', size: 14, color: '#e3a008' }; })
    });
    el.appendChild(h('div', { class: 'chart-title' }, 'Stored cold through the heat wave (drops each afternoon ☀, refills at night)'));
    el.appendChild(h('div', { class: 'chart' }, ch2));

    // night cards
    var cards = nights.map(function (n, i) {
      var ok = n.morning >= 119.999, nextOk = n.morning >= 110;
      var bw = Math.min(100, n.available / 240 * 100);
      return '<div class="nightcard"><h4>Night of Jul ' + n.day + '</h4>' +
        '<div style="font-size:22px;font-weight:800;color:' + (n.available > 0 ? C.air : C.ink3) + '">' + U.fmt(n.available, 0) + ' Wh</div><div class="small-note">could be recovered</div>' +
        '<div style="height:8px;background:#eef0f3;border-radius:4px;margin:6px 0;position:relative"><div style="height:8px;width:' + bw + '%;background:' + C.air + ';border-radius:4px"></div><div title="110 Wh daily need" style="position:absolute;left:' + (110 / 240 * 100) + '%;top:-3px;width:2px;height:14px;background:' + C.warm + '"></div></div>' +
        '<div class="small-note">' + (n.available >= 240 ? 'passes the 240 Wh full-reset test' : n.available >= 110 ? 'covers one day, not a full reset' : 'below one day\'s need') + '</div>' +
        '<div class="res">Next morning: ' + U.fmt(n.morning, 0) + ' / 120 Wh</div>' +
        '<div class="res ' + (nextOk ? 'ok' : 'no') + '">' + (ok ? '✓ starts the day full' : nextOk ? '✓ enough for the day' : '✗ short ' + U.fmt(110 - n.morning, 0) + ' Wh next day') + '</div></div>';
    }).join('');
    document.getElementById('rec-nights').innerHTML = '<div class="nights">' + cards + '</div>' +
      (st.station === 'PHX' && thr <= 31 ? '<div class="callout">Phoenix never dropped below 33.3 °C on these nights. Any wax that still makes 31.8 °C water in the afternoon (melt ≲ 30 °C) can\'t refreeze in that air, and a bigger fan can\'t change that. Try sliding the melt temperature up and watch the afternoon fail instead.</div>' : '');
  }

  /* ---------------- verification ---------------- */
  function verify() {
    var rows = [], pass = 0, total = 0;
    function add(label, rep, py, js, tol, unit) {
      var ok = Math.abs(js - py) <= tol; total++; if (ok) pass++;
      rows.push('<tr><td>' + label + '</td><td>' + rep + '</td><td>' + (typeof py === 'number' ? +py.toFixed(6) : py) + '</td><td>' + (+js.toFixed(6)) + '</td><td class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✗') + '</td></tr>');
    }
    PY.dis.forEach(function (c) {
      var r = Model.discharge({ reverse: c.rev, latent: c.lat });
      var tag = (c.rev ? 'Reverse every 10 min' : 'One direction') + ', ' + c.lat / 1000 + ' kJ/kg';
      add(tag + ': lowest power (W)', c.rep[0] + ' W', c.min, r.minPower, 1e-6);
      add(tag + ': hottest outlet (°C)', c.rep[1] + ' °C', c.peak, r.peakOutlet, 1e-6);
      add(tag + ': energy delivered (Wh)', '—', c.wh, r.totalWh, 1e-6);
    });
    add('Thickest wax that still holds 100 W (mm)', '≈ 4.93 mm', PY.depth, Model.maxDepth() * 1000, 1e-9);
    ['WMC', 'PHX'].forEach(function (stn) {
      Model.recharge(stn).nights.forEach(function (n, i) {
        var ref = PY.nights[stn];
        add((stn === 'WMC' ? 'Nevada' : 'Phoenix') + ' night of Jul ' + n.day + ': available / morning (Wh)', ref.avail[i] + ' / ' + ref.morning[i], ref.avail[i] * 1000 + ref.morning[i], Math.round(n.available) * 1000 + Math.round(n.morning), 0);
      });
    });
    // hourly rows vs report CSV
    var bad = 0, n = 0;
    ['WMC', 'PHX'].forEach(function (stn) {
      Model.recharge(stn).nights.forEach(function (nt) {
        nt.hours.forEach(function (hr) {
          n++;
          var ref = window.HOURLY_REF.filter(function (r) { return r[0] === stn && r[1] === hr.local; })[0];
          if (!ref || ref[2] !== hr.stamp || Math.abs(ref[4] - +hr.q.toFixed(2)) > 0.005) bad++;
        });
      });
    });
    add('Hourly rows matching hourly-recharge.csv', '100 rows', 100, n - bad, 0);
    var el = document.getElementById('verify-table');
    el.innerHTML = '<h3 style="margin-bottom:6px">JavaScript port vs the report\'s Python model</h3>' +
      '<p class="small-note" style="margin-bottom:10px">The "Python" column is check_design.py\'s own printout. The "JavaScript" column is computed live in this browser by js/model.js, a line-by-line port. To re-run the comparison against Python itself, run <code>node site/tools/verify.js</code>; it calls Python and compares every number.</p>' +
      '<table class="vt"><thead><tr><th>Check</th><th>Report</th><th>Python</th><th>JavaScript (live)</th><th>Match</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>';
    var badge = document.getElementById('works-check');
    badge.className = 'checkbadge' + (pass === total ? '' : ' bad');
    badge.textContent = (pass === total ? '✓ ' : '✗ ') + 'JS model matches Python: ' + pass + '/' + total + ' checks';
    badge.onclick = function () { tabSet('verify'); };
  }

  var tabSet;
  function showTab(v) {
    ['discharge', 'recharge', 'verify'].forEach(function (k) { document.getElementById('works-' + k).hidden = k !== v; });
    if (v === 'recharge') renderRecharge();
    if (v === 'discharge') renderDischarge();
  }

  Screens.works = {
    init: function () {
      buildDischargeControls(); buildRechargeControls();
      tabSet = U.seg('works-tab', showTab);
      renderDischarge();
      setTimeout(verify, 30);
    }
  };
})();
