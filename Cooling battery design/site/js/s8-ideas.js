/* Screen 8 — Ideas board: built-in ideas (ideas.js) + your own cards (localStorage), export/import as JSON. */
(function () {
  'use strict';
  var U = UI, C = U.C, h = U.h;
  var KEY = 'ncb-ideas-v1', SKEY = 'ncb-status-v1';
  var fTarget = 'all', fStatus = 'all';
  var TARGETS = { 'hot-nights': 'Hot nights', 'fan-electricity': 'Fan electricity', 'tank-comparison': 'Tank comparison', 'novelty': 'Novelty', 'cost': 'Cost' };
  var STATUS = { 'untested': 'Untested', 'promising': 'Promising', 'ruled-out': 'Ruled out' };
  var ORDER = ['untested', 'promising', 'ruled-out'];

  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alertBox('Couldn\'t save in this browser (storage blocked or full). Use "Export" to keep your ideas.'); return false; } }
  function mine() { return load(KEY, []); }
  function overrides() { return load(SKEY, {}); }
  function esc(x) { return String(x === undefined ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function alertBox(msg) { var s = document.getElementById('idea-summary'); var d = h('div', { class: 'callout', html: esc(msg) }); s.prepend(d); setTimeout(function () { d.remove(); }, 6000); }

  function allIdeas() {
    var ov = overrides();
    var builtIn = (window.IDEAS || []).map(function (i) { return Object.assign({}, i, { builtIn: true, status: ov[i.id] || i.status }); });
    return builtIn.concat(mine().map(function (i) { return Object.assign({}, i, { builtIn: false }); }));
  }

  function summary() {
    var el = document.getElementById('idea-summary');
    el.innerHTML = '<div class="panel" style="display:grid;grid-template-columns:repeat(3,1fr) 1.2fr;gap:14px;font-size:14px">' +
      '<div><div class="kicker" style="font-size:12px;font-weight:800;color:' + C.bad + ';text-transform:uppercase;letter-spacing:.05em">Problem 1 · Hot nights</div>Phoenix recovers 0 Wh. <b>Siting</b> fixes it by avoiding Phoenix; the <b>wet pad</b> rescues Nevada\'s rare hot night; <b>melt temperature</b> can\'t.</div>' +
      '<div><div class="kicker" style="font-size:12px;font-weight:800;color:' + C.bad + ';text-transform:uppercase;letter-spacing:.05em">Problem 2 · Fan electricity</div>700 kWh per event. A <b>slow, smart fan</b> → ~120 kWh (model estimate). <b>Water-side recharge</b> → 250 kWh. <b>Host fans</b> → no change.</div>' +
      '<div><div class="kicker" style="font-size:12px;font-weight:800;color:' + C.bad + ';text-transform:uppercase;letter-spacing:.05em">Problem 3 · The water tank</div><b>Water-side recharge</b> removes the air gaps: ≈460 m² vs the tank\'s 603 m². The <b>slow fan</b> drops electricity below the tank\'s 252 kWh.</div>' +
      '<div class="callout" style="margin:0"><b>Still unsolved:</b> money. Even if every promising idea works, the report values a data-center event at about $2.07 against $0.43 M of hardware. The next idea should target where an hour of cooling is worth far more (a derate, an outage, a demand charge).</div></div>';
  }

  function card(i) {
    var el = h('article', { class: 'idea' });
    var top = h('div', { class: 'top' });
    top.appendChild(h('h3', null, i.title));
    var pill = h('button', { class: 'status-pill ' + i.status, title: 'Click to change status' }, STATUS[i.status] || i.status);
    pill.addEventListener('click', function () { cycleStatus(i); });
    top.appendChild(pill);
    el.appendChild(top);
    var dbox = h('div', { class: 'diagram-box' });
    var dg = typeof i.diagram === 'function' ? i.diagram() : i.diagram;
    if (dg && /^data:image\//.test(dg)) dbox.appendChild(h('img', { src: dg, alt: 'sketch for ' + i.title }));
    else if (dg && /^\s*<svg/.test(dg)) dbox.innerHTML = dg;
    else dbox.appendChild(h('div', { class: 'small-note', style: 'padding:30px;text-align:center' }, 'No diagram yet'));
    el.appendChild(dbox);
    var body = h('div', { class: 'body' });
    var tg = h('div', { class: 'targets' });
    (i.targets || []).forEach(function (t) { tg.appendChild(h('span', { class: 't' }, '🎯 ' + (TARGETS[t] || t))); });
    (i.hurts || []).forEach(function (t) { tg.appendChild(h('span', { class: 't', style: 'background:#fdeaea;color:#8a1c1c' }, '⚠ worsens ' + (TARGETS[t] || t).toLowerCase())); });
    body.appendChild(tg);
    if (i.effect) body.appendChild(h('div', { class: 'effect' }, i.effect));
    if (i.verdict) body.appendChild(h('div', { class: 'verdict-line ' + i.status }, i.verdict));
    if (i.calc) {
      var det = h('details', null, h('summary', null, 'Back-of-envelope calculation'));
      var calc = h('div', { class: 'calc' });
      if (i.builtIn) calc.innerHTML = i.calc; else calc.textContent = i.calc;
      det.appendChild(calc);
      body.appendChild(det);
    }
    el.appendChild(body);
    var foot = h('div', { class: 'foot' });
    if (i.builtIn) foot.appendChild(h('span', null, 'Built-in · ideas.js'));
    else {
      foot.appendChild(h('span', { class: 'mine-tag' }, 'Yours · saved in this browser'));
      var ed = h('button', { class: 'btn', style: 'margin-left:auto;padding:3px 9px;font-size:12.5px' }, 'Edit');
      ed.addEventListener('click', function () { openForm(i); });
      var del = h('button', { class: 'btn danger', style: 'padding:3px 9px;font-size:12.5px' }, 'Delete');
      del.addEventListener('click', function () { if (del.dataset.armed) { save(KEY, mine().filter(function (x) { return x.id !== i.id; })); render(); } else { del.dataset.armed = 1; del.textContent = 'Click again to delete'; } });
      foot.appendChild(ed); foot.appendChild(del);
    }
    el.appendChild(foot);
    return el;
  }

  function cycleStatus(i) {
    var next = ORDER[(ORDER.indexOf(i.status) + 1) % ORDER.length];
    if (i.builtIn) { var ov = overrides(); ov[i.id] = next; save(SKEY, ov); }
    else { save(KEY, mine().map(function (x) { return x.id === i.id ? Object.assign(x, { status: next }) : x; })); }
    render();
  }

  function render() {
    var grid = document.getElementById('idea-grid'); grid.innerHTML = '';
    var list = allIdeas().filter(function (i) {
      return (fTarget === 'all' || (i.targets || []).indexOf(fTarget) >= 0) && (fStatus === 'all' || i.status === fStatus);
    });
    if (!list.length) grid.appendChild(h('div', { class: 'small-note' }, 'No ideas match these filters.'));
    list.forEach(function (i) { grid.appendChild(card(i)); });
  }

  /* ---------- add / edit form with sketch pad ---------- */
  function openForm(existing) {
    var m = document.getElementById('modal');
    var it = existing || { title: '', targets: [], effect: '', calc: '', status: 'untested', diagram: '' };
    m.innerHTML = '';
    var cardEl = h('div', { class: 'modal-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Idea form' });
    cardEl.innerHTML = '<h2>' + (existing ? 'Edit idea' : 'New idea') + '</h2><div class="form">' +
      '<label>Title<input type="text" id="f-title" value="' + esc(it.title) + '" placeholder="e.g. Store cold in the plant\'s existing condensate tank"></label>' +
      '<div><div style="font-weight:600;font-size:14px;margin-bottom:4px">Which weakness does it target?</div><div class="checks">' +
      Object.keys(TARGETS).map(function (k) { return '<label><input type="checkbox" value="' + k + '"' + (it.targets.indexOf(k) >= 0 ? ' checked' : '') + '> ' + TARGETS[k] + '</label>'; }).join('') + '</div></div>' +
      '<div class="row"><label>Rough effect estimate<input type="text" id="f-effect" value="' + esc(it.effect) + '" placeholder="e.g. fan energy −50%"></label>' +
      '<label>Status<select id="f-status">' + ORDER.map(function (k) { return '<option value="' + k + '"' + (it.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>'; }).join('') + '</select></label></div>' +
      '<label>Notes / calculation<textarea id="f-calc" placeholder="How would you check it with the model?">' + esc(it.calc) + '</textarea></label>' +
      '<div><div style="font-weight:600;font-size:14px;margin-bottom:4px">Diagram: sketch it, or upload an image</div><div class="sketch-wrap"><div class="sketch-tools" id="sk-tools"></div><canvas id="sketch" width="840" height="400"></canvas></div></div>' +
      '</div><div class="modal-actions"><button class="btn" id="f-cancel">Cancel</button><button class="btn primary" id="f-save">Save idea</button></div>';
    m.appendChild(cardEl);
    m.hidden = false;
    var canvas = cardEl.querySelector('#sketch'), ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    var dirty = false;
    if (it.diagram && /^data:image\//.test(it.diagram)) { var img = new Image(); img.onload = function () { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); }; img.src = it.diagram; }
    // tools
    var color = C.ink, width = 4;
    var tools = cardEl.querySelector('#sk-tools');
    [[C.warm, 'warm water'], [C.cool, 'cooled water'], [C.air, 'night air'], [C.wax, 'melted wax'], [C.neu, 'new equipment'], [C.ex, 'existing equipment'], [C.ink, 'ink']].forEach(function (c, idx) {
      var sw = h('span', { class: 'sw' + (c[0] === color ? ' on' : ''), title: c[1], style: 'background:' + c[0] });
      sw.addEventListener('click', function () { color = c[0]; width = 4; tools.querySelectorAll('.sw').forEach(function (x) { x.classList.remove('on'); }); sw.classList.add('on'); });
      tools.appendChild(sw);
    });
    var eraser = h('button', { class: 'btn', style: 'padding:2px 8px;font-size:12.5px' }, 'Eraser');
    eraser.addEventListener('click', function () { color = '#ffffff'; width = 18; tools.querySelectorAll('.sw').forEach(function (x) { x.classList.remove('on'); }); });
    var clear = h('button', { class: 'btn', style: 'padding:2px 8px;font-size:12.5px' }, 'Clear');
    clear.addEventListener('click', function () { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); dirty = true; it.diagram = ''; });
    var up = h('label', { class: 'btn', style: 'padding:2px 8px;font-size:12.5px' }, 'Upload image', h('input', { type: 'file', accept: 'image/*', hidden: 'hidden' }));
    up.querySelector('input').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { var im = new Image(); im.onload = function () { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); var sc = Math.min(canvas.width / im.width, canvas.height / im.height); ctx.drawImage(im, (canvas.width - im.width * sc) / 2, (canvas.height - im.height * sc) / 2, im.width * sc, im.height * sc); dirty = true; }; im.src = rd.result; };
      rd.readAsDataURL(f);
    });
    tools.appendChild(h('span', { style: 'flex:1' })); tools.appendChild(eraser); tools.appendChild(clear); tools.appendChild(up);
    // drawing
    var drawing = false, lastP = null;
    function pos(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; }
    canvas.addEventListener('pointerdown', function (e) { drawing = true; lastP = pos(e); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!drawing) return; var p = pos(e);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(lastP[0], lastP[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); lastP = p; dirty = true;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { canvas.addEventListener(ev, function () { drawing = false; }); });

    function close() { m.hidden = true; m.innerHTML = ''; document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    m.onclick = function (e) { if (e.target === m) close(); };
    cardEl.querySelector('#f-cancel').addEventListener('click', close);
    cardEl.querySelector('#f-save').addEventListener('click', function () {
      var title = cardEl.querySelector('#f-title').value.trim();
      if (!title) { cardEl.querySelector('#f-title').focus(); cardEl.querySelector('#f-title').style.borderColor = C.bad; return; }
      var rec = {
        id: existing ? existing.id : 'mine-' + Date.now(),
        title: title,
        targets: [].slice.call(cardEl.querySelectorAll('.checks input:checked')).map(function (x) { return x.value; }),
        effect: cardEl.querySelector('#f-effect').value.trim(),
        calc: cardEl.querySelector('#f-calc').value.trim(),
        status: cardEl.querySelector('#f-status').value,
        diagram: dirty ? canvas.toDataURL('image/png') : (it.diagram || ''),
        created: existing ? existing.created : new Date().toISOString()
      };
      var list = mine();
      if (existing) list = list.map(function (x) { return x.id === rec.id ? rec : x; }); else list.push(rec);
      if (save(KEY, list)) { close(); render(); }
    });
    cardEl.querySelector('#f-title').focus();
  }

  function exportJSON() {
    var data = { app: 'night-air-cooling-battery ideas', exported: new Date().toISOString(), ideas: mine(), statusOverrides: overrides() };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cooling-battery-ideas-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function importJSON(file) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var data = JSON.parse(rd.result);
        var incoming = Array.isArray(data) ? data : (data.ideas || []);
        var list = mine(), ids = list.map(function (x) { return x.id; });
        var added = 0;
        incoming.forEach(function (x) {
          if (!x || !x.title) return;
          var rec = { id: x.id && ids.indexOf(x.id) < 0 ? x.id : 'mine-' + Date.now() + '-' + added, title: String(x.title), targets: Array.isArray(x.targets) ? x.targets.filter(function (t) { return TARGETS[t]; }) : [], effect: String(x.effect || ''), calc: String(x.calc || ''), status: STATUS[x.status] ? x.status : 'untested', diagram: typeof x.diagram === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,/.test(x.diagram) ? x.diagram : '', created: x.created || new Date().toISOString() };
          list.push(rec); ids.push(rec.id); added++;
        });
        if (data.statusOverrides && typeof data.statusOverrides === 'object') { var ov = overrides(); Object.keys(data.statusOverrides).forEach(function (k) { if (STATUS[data.statusOverrides[k]]) ov[k] = data.statusOverrides[k]; }); save(SKEY, ov); }
        save(KEY, list); render(); alertBox('Imported ' + added + ' idea' + (added === 1 ? '' : 's') + '.');
      } catch (e) { alertBox('That file isn\'t valid ideas JSON.'); }
    };
    rd.readAsText(file);
  }

  Screens.ideas = {
    init: function () {
      U.seg('idea-target', function (v) { fTarget = v; render(); });
      U.seg('idea-status', function (v) { fStatus = v; render(); });
      document.getElementById('idea-add').addEventListener('click', function () { openForm(null); });
      document.getElementById('idea-export').addEventListener('click', exportJSON);
      document.getElementById('idea-import').addEventListener('change', function (e) { if (e.target.files[0]) importJSON(e.target.files[0]); e.target.value = ''; });
      summary(); render();
    }
  };
})();
