/* Checks js/model.js against ../check_design.py.
   Run from anywhere:  node site/tools/verify.js
   Runs the Python script (if python is on PATH), parses its printout and compares every number. */
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { execFileSync } = require('child_process');

const SITE = path.resolve(__dirname, '..');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SITE, 'data', 'weather.js'), 'utf8'), ctx);
const Model = require(path.join(SITE, 'js', 'model.js'));
Model._setObs(ctx.window.WEATHER_OBS);

let py = null;
try {
  py = execFileSync('python', [path.join(SITE, '..', 'check_design.py')], { encoding: 'utf8' });
} catch (e) { console.log('Python not run (' + e.message.split('\n')[0] + '); comparing to report values only.'); }

let fails = 0;
function check(label, js, ref, tol) {
  const ok = Math.abs(js - ref) <= tol;
  if (!ok) fails++;
  console.log((ok ? 'PASS ' : 'FAIL ') + label.padEnd(44) + ' JS ' + String(+js.toFixed(6)).padEnd(14) + ' ref ' + ref);
}

const cases = [[false, 180000], [true, 180000], [true, 160000]];
const pyCases = py ? [...py.matchAll(/reverse, latent, min W, max deg C, Wh (True|False) (\d+) \(([^,]+), ([^,]+), ([^)]+)\)/g)] : [];
const report = [[91.4, 32.33], [100.0, 31.80], [84.2, 32.78]];
cases.forEach(([rev, lat], i) => {
  const r = Model.discharge({ reverse: rev, latent: lat });
  const tag = (rev ? 'reverse' : 'one-way') + ' ' + lat / 1000 + ' kJ/kg';
  check(tag + ' min W vs report', +r.minPower.toFixed(1), report[i][0], 1e-9);
  check(tag + ' peak outlet vs report', +r.peakOutlet.toFixed(2), report[i][1], 1e-9);
  if (pyCases[i]) {
    check(tag + ' min W vs Python', r.minPower, +pyCases[i][3], 1e-6);
    check(tag + ' peak outlet vs Python', r.peakOutlet, +pyCases[i][4], 1e-6);
    check(tag + ' Wh vs Python', r.totalWh, +pyCases[i][5], 1e-6);
  }
});

const depth = Model.maxDepth() * 1000;
check('max model depth mm vs report (4.93)', +depth.toFixed(2), 4.93, 1e-9);
const pyDepth = py && py.match(/Maximum model depth in mm ([\d.]+)/);
if (pyDepth) check('max model depth mm vs Python', depth, +pyDepth[1], 1e-9);

const reportNights = { WMC: { avail: [475, 276, 29, 339, 389], morning: [120, 120, 39, 120, 120] },
                       PHX: { avail: [0, 0, 0, 0, 0], morning: [10, 0, 0, 0, 0] } };
['WMC', 'PHX'].forEach(st => {
  const r = Model.recharge(st);
  r.nights.forEach((n, i) => {
    check(st + ' night ' + n.day + ' available Wh', Math.round(n.available), reportNights[st].avail[i], 0);
    check(st + ' night ' + n.day + ' morning inventory Wh', Math.round(n.morning), reportNights[st].morning[i], 0);
    if (py) {
      const m = py.match(new RegExp(st + ' ' + n.day + ' available/night, morning usable, previous day shortage \\(Wh\\) (\\d+) (\\d+) (\\d+)'));
      if (m) {
        check(st + ' night ' + n.day + ' shortage vs Python', Math.round(n.shortage), +m[3], 0);
      }
    }
  });
});
check('air-side conductance K (W/K) vs report 5.54', +Model.airGain(45).toFixed(2), 5.54, 1e-9);

// Hour-by-hour against the report's hourly-recharge.csv
const hourly = fs.readFileSync(path.join(SITE, '..', 'hourly-recharge.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
let hourlyBad = 0;
['WMC', 'PHX'].forEach(st => {
  Model.recharge(st).nights.forEach(n => n.hours.forEach(h => {
    const row = hourly.find(r => r[0] === st && r[2] === h.local);
    if (!row || Math.abs(+row[5] - +h.q.toFixed(2)) > 0.005 || row[3] !== h.stamp) hourlyBad++;
  }));
});
check('hourly rows differing from hourly-recharge.csv', hourlyBad, 0, 0);

console.log(fails ? '\n' + fails + ' check(s) FAILED' : '\nAll checks passed.');
process.exit(fails ? 1 : 0);
