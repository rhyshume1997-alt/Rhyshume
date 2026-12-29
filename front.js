/* Home page behaviour: the phone menu, the example website, the before and after strip, and the concept picker.
   Without this file the page is complete: the menu is on show, the two Marpet pictures sit side by side and all four concepts are listed. */
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---- phone menu ---- */
  var btn = $('.menu-btn'), nav = $('#site-nav');
  if (btn && nav) {
    var setMenu = function (open) { btn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('menu-open', open); };
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.masthead')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });
    $('.masthead').addEventListener('focusout', function (e) { if (e.relatedTarget && !e.relatedTarget.closest('.masthead')) setMenu(false); });
  }

  /* ---- the opening: once the pictures are in, let it play. Skipped if the reader is already further down or came back to the page. ---- */
  var open = $('#open'), main = open && $('.open-main img', open);
  if (main && !calm.matches) {
    var entry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var pics = [main].concat($$('.open-flick img', open));
    var line = navigator.connection || {}, thrifty = line.saveData || /2g|3g/.test(line.effectiveType || '');
    /* the film is fetched after the picture, starts as the picture opens out, plays through once and rests on its last frame */
    var roll = function () {
      var film = $('#film'), size = window.matchMedia('(min-width: 62rem)').matches ? 'wide' : 'narrow', from = performance.now();
      if (!film || thrifty) return;
      film.muted = true;
      film.addEventListener('playing', function () { open.classList.add('film'); });
      film.addEventListener('canplaythrough', function () {
        setTimeout(function () { if (window.scrollY < open.offsetHeight) film.play().catch(function () {}); }, Math.max(0, 1150 - (performance.now() - from)));
      }, { once: true });
      ['mp4', 'webm'].forEach(function (t) { var s = document.createElement('source'); s.src = '/images/home/sparks-' + size + '.' + t; s.type = 'video/' + t; film.appendChild(s); });
      film.preload = 'auto';
      film.load();
    };
    var begin = function (how) { if (/\b(go|still)\b/.test(open.className)) return; open.classList.add(how); if (how === 'go') roll(); };
    Promise.all(pics.map(function (i) { return i.decode ? i.decode().catch(function () {}) : null; })).then(function () {
      begin(window.scrollY > 200 || (entry && entry.type === 'back_forward') ? 'still' : 'go');
    });
    setTimeout(begin, 3000, 'still'); /* slow connection: show the picture and leave it be */
  }

  /* ---- the example website: pick what visitors need to do and the page changes to match ---- */
  var build = $('#build');
  if (build) {
    var says = { call: 'The example site is built for an urgent call or a quote.', table: 'The example site is built for ordering for the table.', plan: 'The example site is built for planning a week.', shop: 'The example site is built for browsing and adding to a basket.' };
    var picks = $$('.seg button', build);
    picks.forEach(function (b) {
      b.addEventListener('click', function () {
        build.setAttribute('data-mode', b.dataset.mode);
        picks.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $('#build-live').textContent = says[b.dataset.mode];
      });
    });
  }

  /* ---- type a business name and the phone, the address and the stops on the red line use it. It is never sent or stored. ---- */
  var who = $('#who');
  if (who) {
    var spots = $$('[data-who]').map(function (e) { return { e: e, was: e.textContent }; }), url = $('#who-url');
    var name = function () {
      var n = who.value.replace(/\s+/g, ' ').trim();
      spots.forEach(function (s) { s.e.textContent = n || s.was; });
      url.textContent = (n.toLowerCase().normalize('NFD').replace(/&/g, 'and').replace(/[^a-z0-9]/g, '') || 'yourbusiness') + '.co.uk';
    };
    who.addEventListener('input', name);
    if (who.value) name();
  }

  /* ---- before and after: mouse, touch, keyboard or the three buttons ---- */
  var ba = $('#ba');
  if (ba) {
    var stage = $('.ba-stage', ba), input = $('input', ba), jumps = $$('.seg button', ba), touched = false, startX = null, live = false;
    var set = function (p) {
      p = Math.max(0, Math.min(100, p));
      ba.style.setProperty('--p', p);
      input.value = p;
      input.setAttribute('aria-valuetext', p >= 100 ? 'Current site only' : p <= 0 ? 'New build only' : Math.round(p) + ' percent current site, ' + Math.round(100 - p) + ' percent new build');
      jumps.forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.to) === Math.round(p))); });
    };
    var still = function () { touched = true; ba.classList.remove('glide', 'glide-in'); };
    var at = function (e) { var r = stage.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
    input.addEventListener('input', function () { still(); set(Number(input.value)); });
    jumps.forEach(function (b) { b.addEventListener('click', function () { still(); ba.classList.add('glide'); set(Number(b.dataset.to)); }); });
    stage.addEventListener('pointerdown', function (e) {
      if (calm.matches || e.button) return;
      startX = e.clientX; live = e.pointerType === 'mouse';
      stage.setPointerCapture(e.pointerId);
      if (live) { still(); ba.classList.add('held'); set(at(e)); }
    });
    stage.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      /* on a phone, wait for a sideways move so that scrolling past never drags the handle */
      if (!live && Math.abs(e.clientX - startX) > 4) { live = true; still(); ba.classList.add('held'); }
      if (live) set(at(e));
    });
    var drop = function (e) {
      if (startX === null) return;
      if (e.type === 'pointerup' && !live) { still(); ba.classList.add('glide'); set(at(e)); }
      if (e.type === 'pointerup') input.focus({ preventScroll: true });
      startX = null; live = false; ba.classList.remove('held');
    };
    stage.addEventListener('pointerup', drop);
    stage.addEventListener('pointercancel', drop);

    /* The first time it is seen, the new site slides right over the old one, then settles half way. */
    if (!calm.matches && 'IntersectionObserver' in window) {
      set(100);
      var seen = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        seen.disconnect();
        if (!touched) { ba.classList.add('glide-in'); set(0); setTimeout(function () { if (!touched) set(50); }, 1700); }
      }, { threshold: 0.4 });
      seen.observe(stage);
    } else set(50);
  }

  /* ---- concepts: one at a time ---- */
  var tabs = $$('#ft-tabs button');
  if (tabs.length) {
    var show = function (t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t); });
      t.addEventListener('keydown', function (e) {
        var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault(); show(tabs[(to + tabs.length) % tabs.length], true);
      });
    });
    tabs.forEach(function (t) { var p = document.getElementById(t.getAttribute('aria-controls')); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); });
    show(tabs[0]);
  }
})();
