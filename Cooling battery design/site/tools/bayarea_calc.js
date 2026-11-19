/* Same season screening as the "cool-sites" idea (ideas_calc.js section F), for Bay Area stations.
   Run: node site/tools/bayarea_calc.js
   Data: tools/data/bayarea2023.csv, bayarea2024.csv (Iowa Environmental Mesonet, June 1 - Sept 29, UTC). */
const path = require('path');
const fs = require('fs');
const Model = require(path.join(__dirname, '..', 'js', 'model.js'));
const g45 = Model.airGain(45);
const NAMES = { SFO: 'San Francisco Intl', OAK: 'Oakland', SJC: 'San Jose', STS: 'Santa Rosa (near The Geysers)', SAC: 'Sacramento' };
for (const year of [2023, 2024]) {
  const rows = fs.readFileSync(path.join(__dirname, 'data', 'bayarea' + year + '.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
  const idx = {};
  for (const [st, valid, t] of rows) { if (t === 'M' || t === '') continue; idx[st + '|' + valid.slice(0, 13)] = +t; }
  for (const st of Object.keys(NAMES)) {
    const temp = (d, h) => idx[st + '|' + new Date(d.getTime() + (h + 7) * 3600e3).toISOString().slice(0, 13).replace('T', ' ')];
    let usable = 120, hot = 0, served = 0, nightsOK = 0, nights = 0, hotHours = 0, mins = [], maxs = [];
    for (let d = new Date(Date.UTC(year, 5, 1)); d < new Date(Date.UTC(year, 8, 30)); d = new Date(d.getTime() + 864e5)) {
      let hh = 0, mx = -99; for (let h = 12; h < 20; h++) { const t = temp(d, h); if (t !== undefined) { mx = Math.max(mx, t); if (t > 27.8) hh++; } }
      maxs.push(mx);
      if (hh > 0) { hot++; hotHours += hh; const s = Math.min(110, usable); usable -= s; if (s >= 110) served++; }
      let avail = 0, mn = 99; for (let h = 20; h < 30; h++) { const t = temp(d, h); if (t !== undefined) { mn = Math.min(mn, t); avail += Math.max(0, g45 * (26 - t) - 2); } }
      mins.push(mn); nights++; if (avail >= 110) nightsOK++;
      usable = Math.min(120, usable + avail);
    }
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    console.log(`${year} ${st.padEnd(3)} ${NAMES[st].padEnd(30)} hot afternoons ${String(hot).padStart(3)}/121 (${hotHours} h above 27.8 C), served ${hot ? Math.round(100 * served / hot) : '-'}%, nights >=110 Wh ${Math.round(100 * nightsOK / nights)}%, avg night low ${avg(mins).toFixed(1)} C, avg afternoon high ${avg(maxs).toFixed(1)} C, hottest ${Math.max(...maxs).toFixed(1)} C`);
  }
}
