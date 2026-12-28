/* Home page: the red line. It is one enquiry. It leaves the phone at the top, runs down the middle of the page, branches to each
   thing it passes, becomes the handle on the before and after pictures, and ends at the button in the closing section.
   On a narrow screen it runs down the edge and swings into the middle at each stop. With reduced motion it is simply drawn.
   Decoration only: without this file the page reads the same. */
(function () {
  'use strict';
  var main = document.getElementById('main'), NS = 'http://www.w3.org/2000/svg';
  if (!main || !('ResizeObserver' in window)) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)'), wide = window.matchMedia('(min-width: 62rem)');
  var $ = function (s) { return main.querySelector(s); };
  var $$ = function (s) { return [].slice.call(main.querySelectorAll(s)); };
  var make = function (n, c, a) { var e = document.createElementNS(NS, n); e.setAttribute('class', c); for (var k in a) e.setAttribute(k, a[k]); return e; };
  var svg = make('svg', 'line', { 'aria-hidden': 'true', focusable: 'false' });
  var legs = [], links = [], tip, now = 0, goal = 0, running = false, size = '';
  main.appendChild(svg);

  /* a path through the points, with the corners rounded off */
  var route = function (pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1];
      if (!c) { d += 'L' + b[0] + ' ' + b[1]; break; }
      var ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(14, ab / 2, bc / 2);
      if (!r) continue;
      d += 'L' + (b[0] - (b[0] - a[0]) / ab * r) + ' ' + (b[1] - (b[1] - a[1]) / ab * r) + 'Q' + b[0] + ' ' + b[1] + ' ' + (b[0] + (c[0] - b[0]) / bc * r) + ' ' + (b[1] + (c[1] - b[1]) / bc * r);
    }
    return d;
  };
  var leg = function (pts, cls) {
    var d = route(pts), lit = make('path', 'line-lit ' + cls, { d: d });
    svg.appendChild(make('path', 'line-track ' + cls, { d: d }));
    svg.appendChild(lit);
    var len = lit.getTotalLength(), ys = [], n = Math.ceil(len / 16);
    for (var i = 0; i <= n; i++) ys.push(lit.getPointAtLength(len * i / n).y);
    lit.style.strokeDasharray = len + ' ' + len;
    return { el: lit, len: len, ys: ys };
  };
  /* how far along the line the reader has got, given how far down the page they are */
  var reach = function (y) {
    var sum = 0;
    for (var k = 0; k < legs.length; k++) {
      var L = legs[k], lo = -1, hi = L.ys.length - 1;
      while (lo < hi) { var m = (lo + hi + 1) >> 1; if (L.ys[m] <= y) lo = m; else hi = m - 1; }
      if (lo < L.ys.length - 1) return sum + Math.max(0, lo) * L.len / (L.ys.length - 1);
      sum += L.len;
    }
    return sum;
  };

  var draw = function () {
    var box = main.getBoundingClientRect(), W = main.clientWidth, H = main.offsetHeight, big = wide.matches, mid = W / 2;
    var rect = function (e) { var r = e.getBoundingClientRect(); return { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top, m: (r.top + r.bottom) / 2 - box.top, c: (r.left + r.right) / 2 - box.left }; };
    var edge = rect($('.problems .wrap')).l, side = big ? mid : Math.round(edge / 2);
    svg.textContent = ''; legs = []; links = [];
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    var phone = rect($('.bw')), stops = $$('.stop'), last = rect($('.last')), first = rect(stops[0]);
    var pts = [[phone.c, phone.b]];
    if (big) { var turn = Math.max(phone.b, rect($('.try')).b) + 36; pts.push([phone.c, turn], [mid, turn], [mid, last.t]); }
    else {
      stops.concat($('.ba-stage')).map(function (e) { return { e: e, r: rect(e) }; }).sort(function (a, b) { return a.r.t - b.r.t; }).forEach(function (s) {
        var stop = s.e.classList.contains('stop'), inY = stop ? s.r.m : s.r.t - 16, outY = s.r.b + (stop ? 14 : 10);
        if (s.r.t > last.t - 60) { pts.push([side, last.t], [mid, last.t]); return; }
        if (pts.length > 1) pts.push([side, inY]);
        pts.push([mid, inY], [mid, outY], [side, outY]);
      });
    }
    legs.push(leg(pts, ''));
    var go = rect($('.last .btn'));
    legs.push(leg(big ? [[mid, last.t], [mid, go.m], [go.l, go.m]] : [[mid, last.t], [mid, last.t + 38], [side, last.t + 38], [side, go.m], [go.l, go.m]], 'on-red'));

    /* the branches */
    $$('.problems .rows > li, .pair > li, .steps > li, .extras li, .plan-main, .tiles .shot').forEach(function (e) {
      var r = rect(e), solid = e.matches('.plan-main, .shot'), h = e.querySelector('h3'), y = solid && big ? r.m : rect(h || e).m;
      if (e.matches('.plan-main') && big) y = r.t + 72;
      var from = side, to = r.l > mid - 1 || !big ? r.l : r.r, dir = to > from ? 1 : -1;
      if (!solid) to -= dir * (big ? 18 : 2);
      var g = make('g', 'line-link');
      if (big || solid) g.appendChild(make('line', 'line-arm' + (dir < 0 ? ' back' : ''), { x1: from, y1: y, x2: to, y2: y }));
      if (!solid) g.appendChild(make('circle', 'line-dot', { cx: big ? to : from, cy: y, r: big ? 6 : 5 }));
      svg.appendChild(g);
      links.push({ el: g, at: reach(y) });
    });
    stops.forEach(function (s) { links.push({ el: s, at: reach(rect(s).m) }); });
    tip = make('circle', 'line-tip', { r: big ? 8 : 6 });
    svg.appendChild(tip);
    aim(); now = goal; paint();
  };

  var paint = function () {
    var left = now;
    legs.forEach(function (L) {
      var here = Math.max(0, Math.min(L.len, left));
      L.el.style.strokeDashoffset = L.len - here;
      if (left >= 0 && (left <= L.len || L === legs[legs.length - 1])) { var p = L.el.getPointAtLength(here); tip.setAttribute('cx', p.x); tip.setAttribute('cy', p.y); tip.classList.toggle('on-red', L !== legs[0]); }
      left -= L.len;
    });
    links.forEach(function (l) { l.el.classList.toggle('on', now >= l.at - 1); });
  };
  var aim = function () { goal = calm.matches ? Infinity : reach(window.innerHeight * 0.62 - main.getBoundingClientRect().top); goal = Math.min(goal, legs[0].len + legs[1].len); };
  var step = function () {
    var gap = goal - now;
    now = Math.abs(gap) < 0.5 ? goal : now + gap * 0.16;
    paint();
    if (now !== goal) requestAnimationFrame(step); else running = false;
  };
  var kick = function () { aim(); if (!running && now !== goal) { running = true; requestAnimationFrame(step); } };

  new ResizeObserver(function () {
    var s = main.clientWidth + 'x' + main.offsetHeight;
    if (s !== size) { size = s; draw(); }
  }).observe(main);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  window.addEventListener('scroll', kick, { passive: true });
  calm.addEventListener('change', draw);
})();
