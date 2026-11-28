/* Prototype only. Delete this file and every [data-prototype] element at launch.
 * The review toggle outlines every element marked data-verify, so the client can
 * see each claim that still needs confirming. The choice is kept for the session.
 * ?review=1 in the address turns it on, which is handy for sharing.
 */
(function () {
  'use strict';
  var KEY = 'wcs-review';
  var root = document.documentElement;

  function set(on) {
    root.classList.toggle('review', on);
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* private mode */ }
    document.querySelectorAll('[data-review-toggle]').forEach(function (c) { c.checked = on; });
  }

  var start = /[?&]review=1\b/.test(location.search);
  try { start = start || sessionStorage.getItem(KEY) === '1'; } catch (e) { /* ignore */ }

  document.addEventListener('DOMContentLoaded', function () {
    set(start);
    document.querySelectorAll('[data-review-toggle]').forEach(function (c) {
      c.addEventListener('change', function () { set(c.checked); });
    });
  });
})();
