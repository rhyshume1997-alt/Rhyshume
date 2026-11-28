/* Wedding Crèche Scotland: small enhancements. Every page works without this file. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function track(name, props) {
    if (window.wcsAnalytics) window.wcsAnalytics.track(name, props);
  }

  /* ---------- current page in the nav ---------- */
  function markCurrent() {
    var here = location.pathname.replace(/index\.html$/, '');
    document.querySelectorAll('.site-nav a:not(.btn)').forEach(function (a) {
      if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- header hairline once the page scrolls ---------- */
  function stickyHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var update = function () { header.classList.toggle('is-stuck', window.scrollY > 8); };
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ---------- seating board: an accessible tab set ----------
     Arrow keys move between cards (left/right and up/down), Home and End jump,
     Enter or Space or a tap selects. Selection follows focus. */
  function seatingBoard() {
    var board = document.querySelector('[data-seating]');
    if (!board) return;
    var tabs = Array.prototype.slice.call(board.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });

    function select(i, opts) {
      opts = opts || {};
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[j].hidden = !on;
        panels[j].classList.remove('is-entering');
      });
      var panel = panels[i];
      if (!reduceMotion.matches && opts.animate) {
        void panel.offsetWidth; // restart the turn animation
        panel.classList.add('is-entering');
      }
      if (opts.focus) tabs[i].focus();
      if (opts.user) {
        track('seating_card_select', { moment: tabs[i].getAttribute('data-moment') });
        // On narrow screens the detail sits below the cards: bring it into view if it's off screen.
        var r = panel.getBoundingClientRect();
        if (r.top > window.innerHeight - 80 || r.bottom < 80) {
          panel.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
        }
      }
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        if (t.getAttribute('aria-selected') === 'true') return;
        select(i, { animate: true, user: true });
      });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length, next = null;
        switch (e.key) {
          case 'ArrowRight': case 'ArrowDown': next = (i + 1) % n; break;
          case 'ArrowLeft': case 'ArrowUp': next = (i - 1 + n) % n; break;
          case 'Home': next = 0; break;
          case 'End': next = n - 1; break;
          default: return;
        }
        e.preventDefault();
        select(next, { focus: true, animate: true, user: true });
      });
    });
    var start = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
    select(start < 0 ? 0 : start);
    board.classList.add('tabs-ready');
  }

  /* ---------- keepsakes settle into place once, when they come into view ---------- */
  function keepsakes() {
    var prints = document.querySelector('[data-prints]');
    if (!prints || reduceMotion.matches || !('IntersectionObserver' in window)) return;
    var r = prints.getBoundingClientRect();
    if (r.top < window.innerHeight) return; // already on screen: leave them be
    prints.classList.add('is-waiting');
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      prints.classList.remove('is-waiting');
      io.disconnect();
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(prints);
    // never leave them hidden: a fallback in case the observer never fires
    setTimeout(function () { prints.classList.remove('is-waiting'); }, 6000);
  }

  /* ---------- analytics hooks ---------- */
  function hooks() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-track]');
      if (!el) return;
      track(el.getAttribute('data-track'), { location: el.getAttribute('data-track-location') || 'unknown' });
    });
    document.querySelectorAll('details[data-faq]').forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) track('faq_open', { question: d.getAttribute('data-faq') });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    markCurrent();
    stickyHeader();
    seatingBoard();
    keepsakes();
    hooks();
  });
})();
