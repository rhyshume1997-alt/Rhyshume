/* The phone menu. Without this file the nav simply stays visible. */
(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = btn && document.getElementById(btn.getAttribute('aria-controls'));
  if (!nav) return;
  function isOpen() { return btn.getAttribute('aria-expanded') === 'true'; }
  function set(open) { btn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('menu-open', open); }
  btn.addEventListener('click', function () {
    set(!isOpen());
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) {
      set(false);
      btn.focus();
    }
  });
})();
