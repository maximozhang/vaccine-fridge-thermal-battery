/* Navigation: one screen per topic, hash routing, lazy init. */
(function () {
  'use strict';
  var order = ['what', 'day', 'inside', 'works', 'alts', 'novel', 'risks', 'ideas'];
  var current = null, inited = {};
  function show(id) {
    if (order.indexOf(id) < 0) id = 'what';
    if (current === id) return;
    if (current && Screens[current] && Screens[current].hide) Screens[current].hide();
    order.forEach(function (k) {
      document.getElementById('screen-' + k).classList.toggle('active', k === id);
    });
    document.querySelectorAll('.nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.screen === id); });
    var scr = Screens[id];
    if (scr && !inited[id]) {
      inited[id] = true;
      try { scr.init(); } catch (e) { console.error('init ' + id, e); }
    }
    if (scr && scr.show) scr.show();
    current = id;
    document.title = document.getElementById('screen-' + id).dataset.title + ' · Night-Air Cooling Battery';
    document.getElementById('main').scrollTop = 0; window.scrollTo(0, 0);
  }
  function route() { show((location.hash || '#what').slice(1)); }
  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input, textarea, select') || document.getElementById('modal').hidden === false) return;
    var i = order.indexOf(current);
    if (e.key === 'PageDown' || (e.key === 'ArrowRight' && e.altKey)) location.hash = order[Math.min(order.length - 1, i + 1)];
    if (e.key === 'PageUp' || (e.key === 'ArrowLeft' && e.altKey)) location.hash = order[Math.max(0, i - 1)];
  });
  route();
})();
