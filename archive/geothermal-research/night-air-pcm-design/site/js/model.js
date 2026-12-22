/* =====================================================================
   Night-air cooling battery model — a line-by-line JavaScript port of
   ../check_design.py. Works in the browser (window.Model) and in Node
   (require('./model.js')) so tools/verify.js can check it against Python.
   Defaults reproduce the report exactly; extra options only add knobs.
   ===================================================================== */
(function (root) {
  'use strict';

  var RHO_LIQUID = 770;          // kg/m3, liquid paraffin (report [S])
  var FACE_PER_PLATE = 2 * 0.25 * 0.2; // m2: both faces of one 250 x 200 mm plate

  /* ---------- Afternoon discharge: 40-cell axial model, 2 s steps ---------- */
  function discharge(opts) {
    var o = Object.assign({
      reverse: true,        // flip water direction every 10 min
      latent: 180000,       // J/kg effective fusion allowance
      participation: 0.8,   // fraction of face & mass that takes part
      depth: 0.00487,       // m, fully melted wax path per side
      mass: 3,              // kg of wax (Python hard-codes 3)
      boundary: 29,         // degC melting interface (Python hard-codes 29)
      record: false         // keep time series for charts/animation
    }, opts || {});
    var cells = 40, dt = 2;
    var energy = new Float64Array(cells);
    var mass = o.mass * o.participation / cells;
    var area = o.mass / (RHO_LIQUID * o.depth) * o.participation / cells;
    var capacityRate = 100 / 6.2;
    var minimumPower = Infinity, peakOutlet = 0, total = 0;
    var series = [], melt = [], profiles = [];
    var heat = new Float64Array(cells);
    var order = [];

    function passThrough(fraction, out, prof) {
      var rate = capacityRate * fraction;
      var temperature = 38;
      for (var k = 0; k < cells; k++) {
        var i = order[k];
        var m = Math.min(1, energy[i] / (mass * o.latent));
        var b = o.boundary + Math.max(0, energy[i] / mass - o.latent) / 2000;
        var conductance = area / (0.006 + o.depth * m / 0.2);
        var q = rate * (temperature - b) * -Math.expm1(-conductance / rate);
        if (out) out[i] = q;
        temperature -= q / rate;
        if (prof) prof[i] = temperature;      // water temperature leaving cell i
      }
      return rate * (38 - temperature);
    }

    for (var time = 0; time < 3600; time += dt) {
      order.length = 0;
      for (var c = 0; c < cells; c++) order.push(c);
      var flipped = o.reverse && (Math.floor(time / 600) % 2 === 1);
      if (flipped) order.reverse();
      var low = 0.000001, high = 1.0;
      for (var it = 0; it < 15; it++) {
        var mid = (low + high) / 2;
        if (passThrough(mid, null) < 100) low = mid; else high = mid;
      }
      var power = passThrough(high, heat);
      if (o.record && time % 20 === 0) {
        series.push({
          t: time,
          power: power,
          outlet: 38 - power / capacityRate,                // mixed, delivered
          plateOut: 38 - power / (capacityRate * high),     // leaving the plates
          fraction: high,                                    // share of flow sent through plates
          flipped: flipped
        });
      }
      if (o.record && time % 60 === 0) {
        melt.push(meltFractions());
        var prof = new Array(cells);
        passThrough(high, null, prof);
        profiles.push({ temps: prof, flipped: flipped });
      }
      for (var j = 0; j < cells; j++) energy[j] = energy[j] + (heat[j] + 5 / cells) * dt;
      minimumPower = Math.min(minimumPower, power);
      peakOutlet = Math.max(peakOutlet, 38 - power / capacityRate);
      total += power * dt / 3600;
    }
    if (o.record) melt.push(meltFractions());

    function meltFractions() {
      var f = [];
      for (var k = 0; k < cells; k++) f.push(Math.min(1, energy[k] / (mass * o.latent)));
      return f;
    }

    var r = { minPower: minimumPower, peakOutlet: peakOutlet, totalWh: total };
    if (o.record) { r.series = series; r.melt = melt; r.profiles = profiles; }
    return r;
  }

  /* Largest fully-melted wax path (m) that still holds 100 W all hour — Python's 13-step bisection. */
  function maxDepth(opts, lo, hi, steps) {
    var lower = lo || 0.004, upper = hi || 0.006;
    for (var i = 0; i < (steps || 13); i++) {
      var trial = (lower + upper) / 2;
      if (discharge(Object.assign({}, opts || {}, { depth: trial })).minPower >= 99.999) lower = trial; else upper = trial;
    }
    return lower;
  }

  /* Geometry helpers for the linked sliders: mass = plates x face x depth x density */
  function depthFrom(mass, plates) { return mass / (RHO_LIQUID * plates * FACE_PER_PLATE); }
  function massFrom(depth, plates) { return depth * RHO_LIQUID * plates * FACE_PER_PLATE; }

  /* ---------- Night recharge from airport observations ---------- */
  var obsIndex = null;
  function buildIndex(rows) {
    var idx = {};
    rows.forEach(function (r) {
      if (r[2] === null || r[2] === undefined) return;   // Python skips 'M' before indexing
      idx[r[0] + '|' + r[1].slice(0, 13)] = { stamp: r[1], temp: r[2] }; // last valid in the hour wins
    });
    return idx;
  }
  function getIndex() {
    if (!obsIndex) {
      var rows = (typeof window !== 'undefined' && window.WEATHER_OBS) || root.WEATHER_OBS;
      obsIndex = buildIndex(rows);
    }
    return obsIndex;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /* Local July-2023 date/hour (UTC-7) -> observation in that UTC hour bin */
  function obsAt(station, day, hour) {
    var d = new Date(Date.UTC(2023, 6, day, hour + 7));
    var key = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours());
    return getIndex()[station + '|' + key] || null;
  }
  function localLabel(day, hour) {
    var d = new Date(Date.UTC(2023, 6, day, hour));
    return '2023-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours());
  }

  function airGain(airflow) {
    var cAir = 1.1 * 1005 * airflow / 3600;
    var ua = 0.64 / (1 / 16 + 0.005 / 0.2 + 0.003);
    return cAir * -Math.expm1(-ua / cAir);
  }

  function recharge(station, opts) {
    var o = Object.assign({
      endpoint: 26,        // cold endpoint, degC (= melt peak - 2 for RT28HC)
      parasitic: 2,        // W fan heat + parasitic gain while charging
      airflow: 45,         // m3/h
      start: 120, demand: 110, cap: 120,
      days: [21, 22, 23, 24, 25],
      hourly: null         // optional custom function(temp, station, day, hour) -> Wh
    }, opts || {});
    var gain = airGain(o.airflow);
    var usable = o.start, nights = [];
    o.days.forEach(function (day) {
      var supplied = Math.min(o.demand, usable);
      var available = 0, hours = [];
      for (var h = 0; h < 10; h++) {
        var ob = obsAt(station, day, 20 + h);
        var temp = ob ? ob.temp : null;
        var q;
        if (o.hourly) q = temp === null ? 0 : o.hourly(temp, station, day, 20 + h);
        else q = temp !== null ? Math.max(0, gain * (o.endpoint - temp) - o.parasitic) : 0;
        available += q;
        hours.push({ local: localLabel(day, 20 + h), stamp: ob ? ob.stamp : '', temp: temp, q: q });
      }
      var before = usable;
      usable = Math.min(o.cap, usable - supplied + available);
      nights.push({
        day: day,
        dayStartInventory: before,   // charge available that afternoon
        supplied: supplied,          // Wh delivered that afternoon (target 110)
        shortage: o.demand - supplied,
        available: available,        // Wh the night could recover
        morning: usable,             // inventory next morning
        hours: hours
      });
    });
    return { gain: gain, nights: nights };
  }

  var api = {
    discharge: discharge, maxDepth: maxDepth, recharge: recharge, airGain: airGain,
    obsAt: obsAt, depthFrom: depthFrom, massFrom: massFrom,
    FACE_PER_PLATE: FACE_PER_PLATE, RHO_LIQUID: RHO_LIQUID,
    _setObs: function (rows) { obsIndex = buildIndex(rows); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Model = api;
})(typeof window !== 'undefined' ? window : globalThis);
