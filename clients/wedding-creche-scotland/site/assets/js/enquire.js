/* RSVP enquiry form.
 *
 * PROTOTYPE: sending is simulated. Nothing leaves the browser. At launch, replace
 * simulateSend() with a POST to the approved endpoint (see docs/LAUNCH.md).
 *
 * Validation is gentle: nothing is marked wrong until the visitor tries to send.
 * After that, each field re-checks as it changes, so errors clear as they're fixed.
 * Analytics events carry no field values, only event names and counts.
 */
(function () {
  'use strict';

  var form = document.querySelector('[data-enquiry-form]');
  if (!form) return;

  var view = document.querySelector('[data-form-view]');
  var thanks = document.querySelector('[data-thanks]');
  var summary = document.querySelector('[data-error-summary]');
  var summaryList = document.querySelector('[data-error-list]');
  var sendError = document.querySelector('[data-send-error]');
  var submit = form.querySelector('[data-submit]');
  var version = form.getAttribute('data-form-version') || 'v1';
  var attempted = false;
  var started = false;

  function track(name, props) {
    if (window.wcsAnalytics) window.wcsAnalytics.track(name, props);
  }

  /* ---------- "not decided yet" boxes ---------- */
  form.querySelectorAll('[data-toggles]').forEach(function (box) {
    var target = document.getElementById(box.getAttribute('data-toggles'));
    var reveal = box.getAttribute('data-reveal') && document.getElementById(box.getAttribute('data-reveal'));
    function apply() {
      target.disabled = box.checked;
      if (box.checked) { target.value = ''; clearError(target.id); }
      if (reveal) reveal.hidden = !box.checked;
    }
    box.addEventListener('change', function () { apply(); if (attempted) check(target.id); });
    apply();
  });

  /* ---------- rules ---------- */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var RULES = {
    date: function () {
      var el = form.elements.date;
      if (el.disabled) return '';
      if (!el.value) return 'Enter your wedding date, or tick that you haven\'t fixed one yet.';
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var d = new Date(el.value + 'T00:00:00');
      if (isNaN(d)) return 'Enter the date as day, month and year.';
      if (d < today) return 'That date has already passed. Please check the year.';
      return '';
    },
    venue: function () {
      var el = form.elements.venue;
      if (el.disabled) return '';
      return el.value.trim() ? '' : 'Enter your venue, or tick that you haven\'t chosen one yet.';
    },
    children: function () {
      return form.elements.children.value ? '' : 'Choose roughly how many children. "Not sure yet" is fine.';
    },
    ages: function () {
      return form.querySelector('input[name="ages"]:checked') ? '' : 'Tick at least one age group, or "Not sure yet".';
    },
    name: function () {
      return form.elements.name.value.trim().length >= 2 ? '' : 'Enter your name.';
    },
    email: function () {
      var v = form.elements.email.value.trim();
      if (!v) return 'Enter your email address.';
      return EMAIL.test(v) ? '' : 'Enter an email address like name@example.com.';
    }
  };
  var ORDER = ['date', 'venue', 'children', 'ages', 'name', 'email'];

  function fieldEl(id) {
    return id === 'ages' ? form.querySelector('[data-group="ages"]') : document.getElementById(id);
  }
  function focusTarget(id) {
    return id === 'ages' ? form.querySelector('input[name="ages"]') : document.getElementById(id);
  }
  function showError(id, msg) {
    var err = document.getElementById(id + '-error');
    if (!err) return;
    err.textContent = msg;
    err.hidden = !msg;
    var el = fieldEl(id);
    if (id === 'ages') {
      form.querySelectorAll('input[name="ages"]').forEach(function (c) {
        if (msg) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
      });
    } else if (el) {
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    }
  }
  function clearError(id) { showError(id, ''); }
  function check(id) {
    var msg = RULES[id]();
    showError(id, msg);
    return msg;
  }

  function validateAll() {
    var errors = [];
    ORDER.forEach(function (id) {
      var msg = check(id);
      if (msg) errors.push({ id: id, msg: msg });
    });
    return errors;
  }

  function renderSummary(errors) {
    summaryList.innerHTML = '';
    errors.forEach(function (e) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + (e.id === 'ages' ? 'ages-error' : e.id);
      a.textContent = e.msg;
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var t = focusTarget(e.id);
        t.scrollIntoView({ block: 'center' });
        t.focus({ preventScroll: true });
      });
      li.appendChild(a);
      summaryList.appendChild(li);
    });
    summary.hidden = errors.length === 0;
  }

  /* ---------- live re-checking after the first attempt ---------- */
  form.addEventListener('input', onChange);
  form.addEventListener('change', onChange);
  function onChange(e) {
    if (!started) {
      started = true;
      track('enquiry_start', { form_version: version });
    }
    if (!attempted) return;
    var name = e.target.name === 'ages' ? 'ages' : e.target.id;
    if (RULES[name]) {
      check(name);
      var remaining = ORDER.filter(function (id) { return RULES[id](); });
      if (!remaining.length) summary.hidden = true;
    }
  }

  /* ---------- sending ---------- */
  function shouldFail() {
    var box = document.querySelector('[data-simulate-failure]');
    return /[?&]simulate=failure\b/.test(location.search) || (box && box.checked);
  }
  function simulateSend() {
    return new Promise(function (resolve, reject) {
      setTimeout(function () { shouldFail() ? reject(new Error('simulated')) : resolve(); }, 900);
    });
  }

  function setBusy(on) {
    submit.disabled = on;
    submit.setAttribute('aria-busy', on ? 'true' : 'false');
    submit.textContent = on ? 'Sending…' : 'Send your enquiry';
  }

  function showThanks() {
    var first = form.elements.name.value.trim().split(/\s+/)[0];
    var slot = thanks.querySelector('[data-thanks-name]');
    slot.textContent = first ? ', ' + first : '';
    view.hidden = true;
    thanks.hidden = false;
    thanks.classList.add('is-arriving');
    var top = thanks.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    thanks.focus({ preventScroll: true });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    attempted = true;
    sendError.hidden = true;

    // Bots fill the hidden field. Pretend all is well and do nothing.
    if (form.elements.website.value) { showThanks(); return; }

    var errors = validateAll();
    renderSummary(errors);
    if (errors.length) {
      track('enquiry_validation_error', { field_count: errors.length, form_version: version });
      summary.focus();
      return;
    }

    track('enquiry_submit_attempt', { form_version: version });
    setBusy(true);
    simulateSend().then(function () {
      setBusy(false);
      track('enquiry_success', { form_version: version });
      showThanks();
    }, function () {
      setBusy(false);
      track('enquiry_failure', { reason: 'send_failed', form_version: version });
      sendError.hidden = false;
      sendError.setAttribute('tabindex', '-1');
      sendError.focus();
    });
  });
})();
