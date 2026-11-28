/* Wedding Crèche Scotland: analytics events, consent first.
 *
 * Nothing is sent anywhere until two things are true:
 *   1. a provider has been chosen and approved (CONFIG.provider), and
 *   2. the visitor has said yes, if that provider needs consent.
 *
 * Personal enquiry details are never passed to analytics. track() only accepts
 * the property names in ALLOWED_PROPS, and every value must be a short plain token.
 * In the prototype the provider is "debug": events are kept in window.wcsEvents
 * so they can be checked in tests. Nothing leaves the browser.
 */
(function () {
  'use strict';

  var CONFIG = {
    provider: 'debug',        // 'debug' | 'none' | later the approved provider, e.g. 'plausible' or 'ga4'
    requiresConsent: true,    // set by the provider choice: cookieless tools may not need it
    storageKey: 'wcs-consent-v1'
  };

  var ALLOWED_PROPS = ['location', 'moment', 'question', 'page', 'step', 'field_count', 'reason', 'form_version'];
  var TOKEN = /^[a-z0-9_\-]{1,40}$/;

  window.wcsEvents = window.wcsEvents || [];
  var queue = [];

  function readConsent() {
    try { return localStorage.getItem(CONFIG.storageKey); } catch (e) { return null; }
  }
  function writeConsent(v) {
    try { localStorage.setItem(CONFIG.storageKey, v); } catch (e) { /* private mode */ }
  }
  function allowed() {
    if (CONFIG.provider === 'none') return false;
    if (!CONFIG.requiresConsent) return true;
    return readConsent() === 'granted';
  }

  function clean(props) {
    var out = {};
    if (!props) return out;
    ALLOWED_PROPS.forEach(function (k) {
      if (!(k in props)) return;
      var v = props[k];
      if (typeof v === 'number' && isFinite(v)) out[k] = v;
      else if (typeof v === 'string' && TOKEN.test(v)) out[k] = v;
    });
    return out;
  }

  function send(name, props) {
    var payload = { event: name, props: props, path: location.pathname, t: Date.now() };
    if (CONFIG.provider === 'debug') {
      window.wcsEvents.push(payload);
      if (window.console && console.debug) console.debug('[analytics]', name, props);
      return;
    }
    // Real providers are wired here once one is approved. Example shapes:
    // if (CONFIG.provider === 'plausible' && window.plausible) window.plausible(name, { props: props });
    // if (CONFIG.provider === 'ga4' && window.gtag) window.gtag('event', name, props);
  }

  function track(name, props) {
    if (!TOKEN.test(name)) return;
    var safe = clean(props);
    if (allowed()) send(name, safe);
    else if (readConsent() === null && CONFIG.requiresConsent) queue.push([name, safe]); // held in memory only, dropped if declined
  }

  function flush() {
    if (!allowed()) { queue = []; return; }
    queue.splice(0).forEach(function (e) { send(e[0], e[1]); });
  }

  /* ---------- consent notice ---------- */
  var notice = null;
  function closeNotice() {
    if (notice) { notice.remove(); notice = null; }
  }
  function openNotice(returnFocus) {
    if (notice || CONFIG.provider === 'none' || !CONFIG.requiresConsent) return;
    notice = document.createElement('section');
    notice.className = 'consent';
    notice.setAttribute('aria-labelledby', 'consent-title');
    notice.innerHTML =
      '<h2 id="consent-title">Can we count visits?</h2>' +
      '<p>We\'d like to use analytics cookies to see which pages help couples most. Nothing you type into our enquiry form is ever shared with analytics.</p>' +
      '<div class="consent-actions">' +
      '<button type="button" class="btn" data-consent="granted">Allow</button>' +
      '<button type="button" class="btn btn-quiet" data-consent="denied">No thanks</button>' +
      '</div>';
    notice.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]');
      if (!b) return;
      writeConsent(b.getAttribute('data-consent'));
      closeNotice();
      flush();
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    });
    document.body.appendChild(notice);
    if (returnFocus) notice.querySelector('button').focus();
  }

  window.wcsAnalytics = {
    track: track,
    openConsent: openNotice,
    _config: CONFIG
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (CONFIG.requiresConsent && readConsent() === null) openNotice();
    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-consent-open]');
      if (!opener) return;
      e.preventDefault();
      try { localStorage.removeItem(CONFIG.storageKey); } catch (x) { /* private mode */ }
      openNotice(opener);
    });
  });
})();
