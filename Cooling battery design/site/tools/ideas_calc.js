/* Back-of-envelope calculations behind the Ideas board. Uses js/model.js (the verified port).
   Run:  node site/tools/ideas_calc.js
   Every assumption that is not in the report is marked [NEW A]. */
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const SITE = path.resolve(__dirname, '..');
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ['weather.js', 'dewpoint.js']) vm.runInContext(fs.readFileSync(path.join(SITE, 'data', f), 'utf8'), ctx);
const Model = require(path.join(SITE, 'js', 'model.js'));
Model._setObs(ctx.window.WEATHER_OBS);
const r0 = x => Math.round(x), r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;
const line = s => console.log(s);
const DAYS = [21, 22, 23, 24, 25];

/* Generic night simulator with a controller: fan runs only while it helps and the store isn't full. */
function simulate(station, hourlyQ, opts = {}) {
  const cap = 120, demand = 110;
  let usable = 120;
  const out = [];
  for (const day of DAYS) {
    const supplied = Math.min(demand, usable);
    usable -= supplied;
    let avail = 0, runHours = 0, extra = 0;
    for (let h = 0; h < 10; h++) {
      const ob = Model.obsAt(station, day, 20 + h);
      if (!ob) continue;
      const q = hourlyQ(ob.temp, ob, day, 20 + h);
      avail += Math.max(0, q.q);
      if (q.q > 1 && usable < cap) {               // controller: positive duty with 1 W margin, incomplete charge
        const need = cap - usable, frac = Math.min(1, need / q.q);
        usable += q.q * frac;
        runHours += frac;
        extra += (q.cost || 0) * frac;
      }
    }
    out.push({ day, supplied, shortage: demand - supplied, avail, morning: usable, runHours, extra });
  }
  return out;
}
const fmtNights = n => n.map(x => `${x.day}: avail ${r0(x.avail)} Wh, morning ${r0(x.morning)} Wh, short ${r0(x.shortage)}`).join(' | ');

/* ================= A. Slow, variable-speed fan ================= */
line('\n=== A. Variable-speed fan (report fan 1.75 W at 45 m3/h; 8 h budget = 14 Wh) ===');
const UA_AIR = 0.64 / (1 / 16 + 0.005 / 0.2 + 0.003);
const A = {};
for (const s of [1, 0.7, 0.5, 0.4, 0.3]) {
  const g = Model.airGain(45 * s);
  for (const n of [2, 3]) {                         // [NEW A] fan power ~ speed^2 (laminar gaps) .. speed^3 (turbulent)
    const P = 1.75 * Math.pow(s, n);
    const sim = simulate('WMC', T => ({ q: g * (26 - T) - 2 }));
    const fanWh = sim.reduce((a, x) => a + x.runHours * P, 0) / DAYS.length;
    A[s + '_' + n] = { s, n, gain: g, P, fanWhPerNight: fanWh, sim };
    if (n === 2) line(`speed ${s}: K=${r2(g)} W/K (${r0(100 * g / Model.airGain(45))}% of full), mornings ${sim.map(x => r0(x.morning)).join('/')}, shortages ${sim.map(x => r0(x.shortage)).join('/')}`);
    line(`   exponent ${n}: fan ${r2(P)} W, run ${r1(sim.reduce((a, x) => a + x.runHours, 0) / 5)} h/night avg, fan energy ${r1(fanWh)} Wh/night (vs 14 Wh budget)`);
  }
}
// Adaptive: slow (0.4) by default, but full speed on a night where slow can't refill.
{
  const gS = Model.airGain(45 * 0.4), gF = Model.airGain(45);
  let usable = 120, fan = 0; const res = [];
  for (const day of DAYS) {
    const supplied = Math.min(110, usable); usable -= supplied;
    const temps = []; for (let h = 0; h < 10; h++) { const ob = Model.obsAt('WMC', day, 20 + h); temps.push(ob ? ob.temp : null); }
    const slowTotal = temps.reduce((a, T) => a + (T === null ? 0 : Math.max(0, gS * (26 - T) - 2)), 0);
    const fast = slowTotal < 120 - usable;          // [NEW A] perfect overnight forecast
    const g = fast ? gF : gS, P = fast ? 1.75 : 1.75 * 0.16;
    for (const T of temps) { if (T === null) continue; const q = g * (26 - T) - 2; if (q > 1 && usable < 120) { const f = Math.min(1, (120 - usable) / q); usable += q * f; fan += P * f; } }
    res.push({ day, fast, morning: usable, shortage: 110 - supplied });
  }
  A.adaptive = { fanWhPerNight: fan / 5, res };
  line(`adaptive 40%/100%: fan ${r1(fan / 5)} Wh/night, mornings ${res.map(x => r0(x.morning)).join('/')}, shortages ${res.map(x => r0(x.shortage)).join('/')}, full-speed nights ${res.filter(x => x.fast).map(x => x.day).join(',')}`);
  // Scale to the report's geothermal event: fan 83.75 kW x 8 h = 670 kWh; other PCM items 3.56x4 + 16.08
  for (const [k, v] of [['report 8 h', 14], ['full speed stop-when-full', A['1_2'].fanWhPerNight], ['adaptive (n=2)', fan / 5], ['adaptive (n=3)', (fan / 5) * (0.064 / 0.16)]]) {
    const geo = 670 * v / 14 + 3.56 * 4 + 16.08, dc = 35 * v / 14 + 0.356 * 2 + 0.84;
    line(`   ${k}: geothermal ${r0(geo)} kWh/event, data center ${r1(dc)} kWh/event  (tank 252/12.6, dry cooler 132/6.64, evap 144/7.24)`);
  }
}

/* ================= B. Water-side recharge from host dry cooler ================= */
line('\n=== B. Recharge through the water plates with night water from the existing dry cooler ===');
const Cw = 100 / 6.2;                                // same branch flow as discharge
const UAw = 0.64 / (0.006 + 0.005 / 0.2);            // R0 (water film + contact) + 5 mm frozen wax, k=0.2
const Kw = Cw * -Math.expm1(-UAw / Cw);
line(`UA_water=${r2(UAw)} W/K, K_water=${r2(Kw)} W/K  vs air K=${r2(Model.airGain(45))} W/K`);
const B = { Kw };
for (const approach of [4, 2]) {                     // report's dry cooler cold-end approach = 4 K
  for (const st of ['WMC', 'PHX']) {
    const sim = simulate(st, T => ({ q: Kw * (26 - (T + approach)) - 1 }));   // [NEW A] 1 W pump heat
    B[st + approach] = sim;
    line(`approach ${approach} K ${st}: ${fmtNights(sim)}`);
  }
}
{
  const geo = 1.10 * 0.05 * 4000 + 3.56 * 4 + 16.08, dc = 1.10 * 0.05 * 200 + 0.356 * 2 + 0.84;
  B.geo = geo; B.dc = dc;
  line(`electricity (tank's charging assumptions 1.10 x (0.04 fan + 0.01 pump)): geothermal ${r0(geo)} kWh, data center ${r1(dc)} kWh  (was 700 / 36.6)`);
  // Crossover: water path beats air path when Kw(26-T-4)-1 > 5.535(26-T)-2
  const g = Model.airGain(45); const Tx = (Kw * 22 - 1 - g * 26 + 2) / (Kw - g);
  line(`water path recovers more than air path only below ${r1(Tx)} degC air (4 K approach)`);
  // Footprint: drop 9 x 8 mm air gaps; keep 2 mm clearance per cassette [NEW A]
  line(`desk stack 184 mm -> ${8 * 14 + 9 * 2} mm (${r0(100 * (1 - (8 * 14 + 9 * 2) / 184))}% shorter); field rack 100 x 22 mm = 2.2 m -> 100 x 16 mm = 1.6 m`);
}

/* ================= C. Host dry-cooler fans pull air through the module ================= */
line('\n=== C. Existing dry-cooler fans pull night air through the module ===');
{
  const airW = 45 / 3600 * 35;                       // ideal air power, W
  line(`desk: air power ${r2(airW)} W; dedicated blower @25% = ${r2(airW / 0.25)} W; host fan @60% = ${r2(airW / 0.6)} W`);
  const indAir = 1507500 / 3600 * 120 / 1000;        // kW
  line(`field: air power ${r1(indAir)} kW; report already assumes 60% -> ${r2(indAir / 0.6)} kW. Host fans at 60% -> same. Saving 0 kWh/event.`);
}

/* ================= D. Evaporative pre-cooling of night air ================= */
line('\n=== D. Evaporative pre-cooling pad ahead of the air inlet (85% effectiveness [NEW A]) ===');
const dewIdx = {};
for (const r of ctx.window.DEW_OBS) if (r[3] !== null && r[2] !== null) dewIdx[r[0] + '|' + r[1].slice(0, 13)] = r[3];
function wetBulb(T, Td) {                             // Stull (2011), RH from Magnus
  const RH = 100 * Math.exp(17.625 * Td / (243.04 + Td)) / Math.exp(17.625 * T / (243.04 + T));
  return T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.676331)
    + 0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) - 4.686035;
}
const D = {};
for (const flow of [45, 22.5]) {
  for (const st of ['WMC', 'PHX']) {
    const g = Model.airGain(flow), mAir = 1.1 * flow;  // kg of air per hour
    let wbList = [];
    const sim = simulate(st, (T, ob) => {
      const Td = dewIdx[st + '|' + ob.stamp.slice(0, 13)];
      if (Td === undefined) return { q: g * (26 - T) - 2 };
      const Twb = wetBulb(T, Td); wbList.push(Twb);
      const dry = g * (26 - T) - 2;
      const Tpre = T - 0.85 * (T - Twb);
      const wet = g * (26 - Tpre) - 2;
      if (wet <= dry + 1) return { q: dry };
      const litres = 1.25 * mAir * 1005 * (T - Tpre) / 2.43e6;  // +25% blowdown/drift as report
      return { q: wet, cost: litres };
    });
    const water = sim.reduce((a, x) => a + x.extra, 0);
    const recovered = sim.reduce((a, x) => a + Math.min(x.avail, 1e9), 0);
    const delivered = sim.reduce((a, x) => a + x.supplied, 0);
    D[st + flow] = { sim, water, delivered, wbMin: Math.min(...wbList), wbMax: Math.max(...wbList) };
    line(`flow ${flow} ${st}: wet-bulb ${r1(Math.min(...wbList))}-${r1(Math.max(...wbList))} degC; ${fmtNights(sim)}; water ${r1(water)} L over 5 nights; ${r1(water / (delivered / 1000))} L per kWh delivered (evap cooler 1.875)`);
  }
}

{ // Policy 2: pad only on nights a dry forecast says cannot refill [NEW A perfect forecast]
  for (const st of ['WMC', 'PHX']) {
    const g = Model.airGain(45); let usable = 120, water = 0, deliv = 0; const res = [];
    for (const day of DAYS) {
      const s = Math.min(110, usable); usable -= s; deliv += s;
      const hrs = []; for (let h = 0; h < 10; h++) { const ob = Model.obsAt(st, day, 20 + h); if (ob) hrs.push(ob); }
      const dryTot = hrs.reduce((a, ob) => a + Math.max(0, g * (26 - ob.temp) - 2), 0);
      const pad = dryTot < 120 - usable;
      for (const ob of hrs) {
        let q = g * (26 - ob.temp) - 2, L = 0;
        const Td = dewIdx[st + '|' + ob.stamp.slice(0, 13)];
        if (pad && Td !== undefined) { const Tpre = ob.temp - 0.85 * (ob.temp - wetBulb(ob.temp, Td)); const qw = g * (26 - Tpre) - 2; if (qw > q) { q = qw; L = 1.25 * 1.1 * 45 * 1005 * (ob.temp - Tpre) / 2.43e6; } }
        if (q > 1 && usable < 120) { const f = Math.min(1, (120 - usable) / q); usable += q * f; water += L * f; }
      }
      res.push({ day, pad, morning: usable, short: 110 - s });
    }
    D[st + '_needed'] = { water, deliv, res };
    line(`pad only when needed ${st}: pad nights ${res.filter(x => x.pad).map(x => x.day).join(',')}; mornings ${res.map(x => r0(x.morning)).join('/')}; shortages ${res.map(x => r0(x.short)).join('/')}; water ${r2(water)} L total`);
  }
}

/* ================= E. Melt temperature per climate ================= */
line('\n=== E. Melt temperature (peak) m: discharge boundary m+1, recharge endpoint m-2 ===');
const E = [];
for (const m of [25, 26, 27, 28, 29, 30]) {
  const dis = Model.discharge({ boundary: m + 1 });
  // Smallest plate count (3 kg wax) that holds 100 W with either flow mode. The model is not monotonic
  // in area (thin layers deplete the inlet zone), so scan instead of bisecting.
  let plates = null, mode = '';
  for (let pl = 5; pl <= 16.001 && plates === null; pl += 0.25) {
    for (const rev of [true, false]) {
      if (Model.discharge({ boundary: m + 1, depth: Model.depthFrom(3, pl), reverse: rev }).minPower >= 99.999) { plates = pl; mode = rev ? 'reversing' : 'one-way'; break; }
    }
  }
  // also: extra wax at 8 plates
  let massNeed = null;
  for (let kg = 3; kg <= 6.001 && massNeed === null; kg += 0.25) if (Model.discharge({ boundary: m + 1, mass: kg, depth: Model.depthFrom(kg, 8) }).minPower >= 99.999) massNeed = kg;
  const w = Model.recharge('WMC', { endpoint: m - 2 }).nights, p = Model.recharge('PHX', { endpoint: m - 2 }).nights;
  E.push({ m, minPower: dis.minPower, plates, mode, massNeed, wmcShort: w.reduce((a, x) => a + x.shortage, 0) });
  line(`m=${m}: 8-plate min power ${r1(dis.minPower)} W, plates needed ${plates} (${mode}), or wax at 8 plates ${massNeed} kg; WMC avail ${w.map(x => r0(x.available)).join('/')} mornings ${w.map(x => r0(x.morning)).join('/')} short ${r0(w.reduce((a, x) => a + x.shortage, 0))}; PHX avail ${p.map(x => r0(x.available)).join('/')}`);
}
{ // Warm-water customer (e.g. liquid-cooled racks accepting 40 degC supply): shift everything +8 K
  const p = Model.recharge('PHX', { endpoint: 26 + 8 }).nights;
  line(`warm-water +8 K (melt 36, endpoint 34, inlet 46, supply 39.8): PHX avail ${p.map(x => r0(x.available)).join('/')} mornings ${p.map(x => r0(x.morning)).join('/')}`);
  E.warm = p;
}

/* ================= F. Season-long screening at cool-night vs hot-night sites ================= */
line('\n=== F. June-September 2023 and 2024, hourly airport data (IEM), desk-unit model ===');
const OFFSET = { WMC: 7, RNO: 7, PHX: 7, RDM: 7, ELY: 7, BOI: 6, SLC: 6 };
function seasonal(file) {
  const rows = fs.readFileSync(path.join(SITE, 'tools', 'data', file), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
  const idx = {};
  for (const [st, valid, t] of rows) { if (t === 'M' || t === '') continue; idx[st + '|' + valid.slice(0, 13)] = +t; }
  return idx;
}
const g45 = Model.airGain(45);
const F = {};
for (const year of [2023, 2024]) {
  const idx = seasonal('summer' + year + '.csv');
  for (const st of Object.keys(OFFSET)) {
    const temp = (d, h) => { const t = new Date(d.getTime() + (h + OFFSET[st]) * 3600e3); return idx[st + '|' + t.toISOString().slice(0, 13).replace('T', ' ')]; };
    let usable = 120, hot = 0, served = 0, nightsOK = 0, nights = 0, deliveredWh = 0, hotHoursTot = 0;
    for (let d = new Date(Date.UTC(year, 5, 1)); d < new Date(Date.UTC(year, 8, 30)); d = new Date(d.getTime() + 864e5)) {
      // afternoon: is the dry cooler short? (air > 27.8 degC needed for 31.8 degC supply with 4 K approach)
      let hotHours = 0; for (let h = 12; h < 20; h++) { const t = temp(d, h); if (t !== undefined && t > 27.8) hotHours++; }
      const isHot = hotHours > 0;
      if (isHot) { hot++; hotHoursTot += hotHours; const s = Math.min(110, usable); usable -= s; deliveredWh += s; if (s >= 110) served++; }
      let avail = 0; for (let h = 20; h < 30; h++) { const t = temp(d, h); if (t !== undefined) avail += Math.max(0, g45 * (26 - t) - 2); }
      nights++; if (avail >= 110) nightsOK++;
      usable = Math.min(120, usable + avail);
    }
    F[st + year] = { hot, served, nightsOK, nights, deliveredWh, hotHoursTot };
    line(`${year} ${st}: nights recovering >=110 Wh ${nightsOK}/${nights} (${r0(100 * nightsOK / nights)}%); hot afternoons ${hot}; hot afternoons fully served ${served} (${hot ? r0(100 * served / hot) : 0}%)`);
  }
}

fs.writeFileSync(path.join(__dirname, 'ideas_calc_output.json'), JSON.stringify({ A: { adaptive: A.adaptive }, B, D: Object.fromEntries(Object.entries(D).map(([k, v]) => [k, { water: v.water, delivered: v.delivered, mornings: (v.sim || v.res).map(x => x.morning) }])), E, F }, null, 1));
