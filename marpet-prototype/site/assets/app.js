// Marpet prototype: progressive enhancement only. Every page is a real HTML file,
// so links, direct URLs and back/forward work with this script switched off.
(() => {
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EASE_HEAVY = 'cubic-bezier(.6,.02,.2,1)';   // slow start, firm settle
  const EASE_SETTLE = 'cubic-bezier(.16,.84,.3,1)'; // decelerate to rest, no bounce
  let busy = false, cleanup = [];

  /* ---------- transition panel ---------- */
  const panel = document.createElement('div');
  panel.className = 'mp-panel';
  panel.setAttribute('aria-hidden', 'true');
  panel.innerHTML = '<div class="mp-panel__face plate"><i class="bolt tl"></i><i class="bolt tr"></i><i class="bolt bl"></i><i class="bolt br"></i><span class="mp-panel__label"></span><span class="mp-panel__hinge"></span></div>';
  const shutter = document.createElement('div');
  shutter.className = 'mp-shutter';
  shutter.setAttribute('aria-hidden', 'true');
  shutter.innerHTML = '<div class="mp-shutter__slats"></div><div class="mp-shutter__bar"></div>';
  const live = document.createElement('div');
  live.className = 'visually-hidden';
  live.setAttribute('aria-live', 'polite');
  document.body.append(panel, shutter, live);
  const face = panel.firstElementChild;
  const label = $('.mp-panel__label', panel);

  const anim = (el, frames, o) => el.animate(frames, { fill: 'forwards', ...o }).finished;

  // matrix that maps the full-viewport panel onto a source rectangle
  function rectTransform(r, extra = '') {
    const sx = r.width / innerWidth, sy = r.height / innerHeight;
    return `translate(${r.left}px, ${r.top}px) scale(${sx}, ${sy}) ${extra}`;
  }

  const transitions = {
    // Default: the page dims for a moment and the new one fades in. Navigation never waits on theatre.
    fade: async (src, name, swap) => {
      const m = $('main');
      await m.animate({ opacity: [1, 0] }, { duration: 120, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
      await swap();
      $('main').animate({ opacity: [0, 1], transform: ['translateY(6px)', 'none'] }, { duration: 240, easing: 'cubic-bezier(.2,.7,.3,1)' });
    },
    // Plate: lifts from the selected item, swings up to face the viewer, then opens on its hinge.
    async plate(src, name, swap, back) {
      label.textContent = name;
      panel.style.display = 'block';
      const r = src ? src.getBoundingClientRect() : { left: innerWidth * 0.3, top: innerHeight - 8, width: innerWidth * 0.4, height: 8 };
      face.style.transformOrigin = '0 0';
      if (!back) {
        await anim(face, [
          { transform: rectTransform(r, 'rotateX(0deg)'), boxShadow: '0 2px 6px rgba(0,0,0,.4)', opacity: src ? 1 : 0 },
          { transform: rectTransform({ left: r.left, top: r.top - 14, width: r.width, height: r.height }, 'rotateX(-14deg)'), boxShadow: '0 30px 40px rgba(0,0,0,.5)', opacity: 1, offset: 0.22, easing: EASE_HEAVY },
          { transform: 'translate(0,0) scale(1,1) rotateX(0deg)', boxShadow: '0 0 0 rgba(0,0,0,0)', opacity: 1 },
        ], { duration: 520, easing: 'ease-out' });
        await swap();
        face.style.transformOrigin = '0 50%';
        await anim(face, [
          { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
          { transform: 'rotateY(-97deg)', filter: 'brightness(.55)' },
        ], { duration: 470, easing: EASE_HEAVY });
      } else {
        // going back: the hinged plate closes, then lowers away
        face.style.transformOrigin = '0 50%';
        await anim(face, [
          { transform: 'rotateY(-97deg)', filter: 'brightness(.55)' },
          { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
        ], { duration: 480, easing: EASE_SETTLE });
        await swap();
        face.style.transformOrigin = '50% 100%';
        await anim(face, [
          { transform: 'translateY(0) rotateX(0deg)' },
          { transform: 'translateY(6%) rotateX(-18deg)', offset: 0.3, easing: EASE_HEAVY },
          { transform: 'translateY(104%) rotateX(-62deg)' },
        ], { duration: 560, easing: 'ease-in' });
      }
      panel.style.display = 'none';
      face.getAnimations().forEach((a) => a.cancel());
    },
    // Shutter: a workshop roller shutter comes down, then lifts on the new page.
    async shutter(src, name, swap) {
      shutter.style.display = 'block';
      await anim(shutter, [{ transform: 'translateY(-101%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: EASE_SETTLE });
      await swap();
      await anim(shutter, [{ transform: 'translateY(0)' }, { transform: 'translateY(-101%)' }], { duration: 620, easing: EASE_HEAVY, delay: 80 });
      shutter.style.display = 'none';
      shutter.getAnimations().forEach((a) => a.cancel());
    },
    // Frame: a framed photograph lifts off the wall and expands into the project page.
    async frame(src, name, swap) {
      const img = src && ($('.wk__frame img', src) || $('img', src));
      if (!img) return transitions.plate(src, name, swap);
      const r = img.getBoundingClientRect();
      const fly = document.createElement('div');
      fly.className = 'mp-fly';
      fly.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      document.body.append(fly);
      const from = { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' };
      await anim(fly, [
        { ...from, transform: 'perspective(1400px) rotateY(0deg)', boxShadow: '0 4px 10px rgba(0,0,0,.4)' },
        { left: (r.left - 6) + 'px', top: (r.top - 16) + 'px', width: r.width + 12 + 'px', height: r.height + 8 + 'px', transform: 'perspective(1400px) rotateY(-9deg)', boxShadow: '0 40px 60px rgba(0,0,0,.55)', offset: 0.25, easing: EASE_HEAVY },
        { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', transform: 'perspective(1400px) rotateY(0deg)', boxShadow: '0 0 0 rgba(0,0,0,0)' },
      ], { duration: 640, easing: 'ease-out' });
      await swap();
      const dest = $('[data-frame-target] img');
      if (dest) {
        const d = dest.getBoundingClientRect();
        await anim(fly, [
          { left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', opacity: 1 },
          { left: d.left + 'px', top: d.top + 'px', width: d.width + 'px', height: d.height + 'px', opacity: 1, offset: 0.85 },
          { left: d.left + 'px', top: d.top + 'px', width: d.width + 'px', height: d.height + 'px', opacity: 0 },
        ], { duration: 620, easing: EASE_HEAVY });
      } else {
        await anim(fly, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
      }
      fly.remove();
    },
  };

  /* ---------- navigation ---------- */
  function sameSitePage(a) {
    if (!a || a.target || a.hasAttribute('download') || a.hasAttribute('data-no-nav') || a.origin !== location.origin) return false;
    if (!/\.html$|\/$/.test(a.pathname)) return false;
    if (a.pathname === location.pathname && a.hash) return false;
    return a.hasAttribute('data-nav') || !!a.closest('[data-nav-scope]');
  }

  async function load(url) {
    const res = await fetch(url, { headers: { 'X-Requested-With': 'mp-nav' } });
    if (!res.ok) throw new Error(res.status);
    return new DOMParser().parseFromString(await res.text(), 'text/html');
  }

  function applyPage(doc, url, push) {
    teardown();
    document.title = doc.title;
    $('main').replaceWith(doc.querySelector('main'));
    document.body.dataset.page = doc.body.dataset.page;
    const cur = doc.body.dataset.section;
    $$('.nav a').forEach((a) => {
      if (a.dataset.section === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (push) history.pushState({ mp: 1 }, '', url);
    const hash = new URL(url, location.href).hash;
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView(); else scrollTo(0, 0);
    closeMenu();
    const main = $('main');
    main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
    live.textContent = document.title;
    init();
  }

  async function navigate(url, { src = null, type = 'fade', name = '', push = true, back = false } = {}) {
    if (busy) return;
    busy = true;
    document.documentElement.classList.add('is-navigating');
    const pending = load(url);
    pending.catch(() => {});
    try {
      const swap = async () => applyPage(await pending, url, push);
      if (reduce.matches) await swap();
      else await (transitions[type] || transitions.fade)(src, name, swap, back);
    } catch (e) {
      location.href = url; // anything goes wrong: ordinary navigation
      return;
    } finally {
      busy = false;
      document.documentElement.classList.remove('is-navigating');
      panel.style.display = 'none'; shutter.style.display = 'none';
    }
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!sameSitePage(a)) return;
    e.preventDefault();
    if (a.href === location.href) { scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); return; }
    const src = a.querySelector('[data-plate]') || a.closest('[data-plate]') || a;
    navigate(a.href, { src, type: a.dataset.transition || 'fade', name: a.dataset.name || a.textContent.trim().slice(0, 40) });
  });
  history.replaceState({ mp: 1 }, '');
  let lastPath = location.pathname;
  addEventListener('popstate', () => {
    if (location.pathname === lastPath) return; // hash change only
    navigate(location.href, { push: false, back: true, name: '' }).then(() => { lastPath = location.pathname; });
  });
  const _push = history.pushState.bind(history);
  history.pushState = (...a) => { _push(...a); lastPath = location.pathname; };

  /* ---------- menu ---------- */
  const menuBtn = $('.menu-btn');
  function closeMenu() { document.body.classList.remove('menu-open'); menuBtn && menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn && menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- per-page behaviour ---------- */
  function teardown() {
    cleanup.forEach((f) => f()); cleanup = [];
    if (window.MP) window.MP.kill();
  }
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); cleanup.push(() => el.removeEventListener(ev, fn, o)); };

  // ---- Video slots (content/media.json). A slot with footage renders as <video data-video>; this loads it
  // only when needed, plays it only while it can be seen, and in "scrub" mode lets scroll move through it.
  // Reduced motion, data saver, or a failed load leave the poster frame in place. ----
  const saveData = () => Boolean(navigator.connection && navigator.connection.saveData);
  const videoOK = () => !reduce.matches && !saveData();
  function loadVideo(v) {
    if (v.dataset.loaded || !videoOK()) return false;
    v.dataset.loaded = '1';
    v.src = (innerWidth < 760 && v.dataset.srcMobile) || v.dataset.src;
    v.addEventListener('error', () => v.removeAttribute('src'), { once: true });   // back to the poster
    v.load();
    return true;
  }
  const playVideo = (v) => { if (v.dataset.mode === 'scrub') return; loadVideo(v); if (v.getAttribute('src') && v.paused) v.play().catch(() => {}); };
  const pauseVideo = (v) => { if (!v.paused) v.pause(); };
  // videos on the homepage stage: only the shot that is showing plays
  // (shots stack, so the last visible one is on top: only it plays, and only its "to film" note shows)
  function syncStage(section) {
    const shots = $$('.shot', section), shown = shots.filter((s) => getComputedStyle(s).visibility === 'visible' && +getComputedStyle(s).opacity > 0.01);
    const top = shown[shown.length - 1];
    shots.forEach((s) => {
      s.classList.toggle('is-top', s === top);
      const v = $('video[data-video]', s);
      if (!v) return;
      if (s === top || (shown.includes(s) && top && +getComputedStyle(top).opacity < 0.99)) playVideo(v); else pauseVideo(v);
    });
  }
  function initVideo() {
    // posters are fetched only as a clip nears the screen, so they never compete with the first photograph
    const posters = $$('video[data-poster]');
    if (posters.length) {
      const setPoster = (v) => { if (!v.poster) v.poster = v.dataset.poster; };
      if (!('IntersectionObserver' in window)) posters.forEach(setPoster);
      else { const pio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { setPoster(e.target); pio.unobserve(e.target); } }), { rootMargin: '800px 0px' }); posters.forEach((v) => pio.observe(v)); cleanup.push(() => pio.disconnect()); }
    }
    const vids = $$('video[data-video]').filter((v) => !v.closest('.shot'));
    if (!vids.length || !videoOK()) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? playVideo(e.target) : pauseVideo(e.target))), { threshold: 0.15 });
    vids.filter((v) => v.dataset.mode !== 'scrub').forEach((v) => io.observe(v));
    cleanup.push(() => io.disconnect());
    const scrub = vids.filter((v) => v.dataset.mode === 'scrub');
    if (!scrub.length) return;
    let ticking = false;
    const update = () => {
      ticking = false;
      scrub.forEach((v) => {
        const box = v.closest('[data-film-band]') || v.parentElement, r = box.getBoundingClientRect();
        if (r.bottom < -innerHeight || r.top > innerHeight * 2) return;
        loadVideo(v);
        const span = r.height - innerHeight, p = span > 0 ? clamp01(-r.top / span) : clamp01((innerHeight - r.top) / (innerHeight + r.height));
        if (v.duration && Math.abs(v.currentTime - p * v.duration) > 0.04 && !v.seeking) v.currentTime = Math.min(v.duration - 0.05, p * v.duration);
      });
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    on(window, 'scroll', onScroll, { passive: true });
    scrub.forEach((v) => on(v, 'loadedmetadata', onScroll));
    update();
  }

  // Homepage opening (Rev 3): about 3.3 s, once per browsing session, never in the way. The header,
  // menu and quote button work from the first frame; scrolling, Skip or Escape resolve the opening
  // quickly into its final frame. If the photograph is slow, or motion is reduced, the settled hero
  // is shown straight away. A clip in the home-weld media slot plays inside the opening when supplied.
  function initHero() {
    const section = $('[data-open]');
    if (!section || !section.classList.contains('forge')) return;
    const skip = $('[data-hero-skip]', section), replay = $('[data-hero-replay]', section);
    const MP = window.MP, q = new URLSearchParams(location.search), html = document.documentElement;
    const settle = () => { html.classList.remove('forge-pending'); section.classList.remove('is-playing'); section.classList.add('is-static', 'is-done', 'is-ready'); skip.hidden = true; };
    if (!MP || reduce.matches || q.has('static')) { settle(); return; }
    let seen = false;
    try { seen = sessionStorage.getItem('mp-open') === '1'; } catch (e) {}
    const vid = $('.forge__weld video[data-video]', section);
    let tl = null, gate = 0;
    const done = () => { section.classList.remove('is-playing'); section.classList.add('is-done', 'is-ready'); skip.hidden = true; replay.hidden = false; };
    const play = () => {
      try { sessionStorage.setItem('mp-open', '1'); } catch (e) {}
      if (tl) tl.kill();
      section.classList.remove('is-static', 'is-done'); section.classList.add('is-playing', 'is-ready');
      skip.hidden = false; replay.hidden = true;
      if (vid && loadVideo(vid)) { vid.loop = false; vid.currentTime = 0; vid.play().catch(() => {}); }
      tl = MP.forge(section, { weld: !!vid }).eventCallback('onComplete', done);
      tl.play(0);
    };
    const end = () => { if (tl && section.classList.contains('is-playing')) MP.gsap.to(tl, { progress: 1, duration: 0.45, ease: 'power2.out', overwrite: true }); };
    if (seen && !q.has('intro')) { settle(); replay.hidden = false; }
    else {
      const img = $('.forge__photo', section);
      let started = false;
      const go = () => { if (started) return; started = true; clearTimeout(gate); play(); };
      gate = setTimeout(() => { if (!started) { started = true; settle(); replay.hidden = false; } }, 900);
      cleanup.push(() => clearTimeout(gate));
      if (img.complete && img.naturalWidth) go();
      else { on(img, 'load', go); on(img, 'error', () => { clearTimeout(gate); started = true; settle(); }); }
    }
    on(skip, 'click', end);
    on(window, 'keydown', (e) => { if (e.key === 'Escape') end(); });
    on(window, 'wheel', end, { passive: true });
    on(window, 'touchmove', end, { passive: true });
    on(window, 'scroll', end, { passive: true });
    on(window, 'resize', () => { if (tl && section.classList.contains('is-playing')) tl.progress(1); });
    on(replay, 'click', () => { scrollTo(0, 0); play(); });
    cleanup.push(() => { if (tl) tl.kill(); });
  }

  // ---- Services index: choosing a service sends the steel sheet (a real crop of the Marpet conveyor
  // panel, turned upright) across the stage; the new photograph is uncovered exactly behind its
  // trailing edge. Pointer, keyboard focus and touch all choose; the links still go to the pages.
  // A new choice mid-sweep finishes the current one at once, so it never queues up or lags. ----
  function initSvx() {
    const box = $('[data-svx]');
    if (!box) return;
    const items = $$('[data-svx-item]', box), slides = $$('[data-svx-slide]', box), stage = $('.svx__stage', box);
    const sheet = $('.svx__sheet', box), lead = $('[data-svx-lead]', box), link = $('[data-svx-link]', box);
    // the steel sheet is only needed once the index is near the screen
    if (sheet && sheet.dataset.src) { const sio = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { sheet.src = sheet.dataset.src; sio.disconnect(); } }, { rootMargin: '600px 0px' }); sio.observe(box); cleanup.push(() => sio.disconnect()); }
    let current = 0, anims = [];
    const show = (i) => {
      if (i === current || !slides[i]) return;
      anims.forEach((a) => a.finish()); anims = [];
      const A = slides[current], Bn = slides[i];
      items.forEach((el, k) => el.classList.toggle('is-on', k === i));
      const it = items[i];
      lead.textContent = it.dataset.lead; link.href = it.dataset.href; link.textContent = 'View ' + it.dataset.short;
      current = i;
      if (reduce.matches || !sheet || !stage.offsetWidth) { A.classList.remove('is-on'); Bn.classList.add('is-on'); return; }
      const W = stage.offsetWidth, sw = sheet.offsetWidth, D = 620, ease = 'cubic-bezier(.65,0,.35,1)';
      Bn.classList.add('is-on'); Bn.style.zIndex = '2'; A.style.zIndex = '1';
      // the new photograph is uncovered from the left, its edge riding the sheet's trailing edge
      const reveal = Bn.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, { duration: D, easing: ease, fill: 'both', delay: 0 });
      const slide = sheet.animate({ transform: [`translateX(${-sw}px)`, `translateX(${W}px)`] }, { duration: D * (W + sw) / W, easing: ease });
      const settle = Bn.firstElementChild.animate({ transform: ['scale(1.04)', 'scale(1)'] }, { duration: D * 1.6, easing: 'cubic-bezier(.23,1,.32,1)' });
      anims = [reveal, slide, settle];
      reveal.finished.then(() => { A.classList.remove('is-on'); A.style.zIndex = Bn.style.zIndex = ''; reveal.cancel(); }).catch(() => {});
    };
    items.forEach((el, i) => {
      const a = $('a', el);
      if (matchMedia('(hover: hover) and (pointer: fine)').matches) on(el, 'pointerenter', () => show(i));
      on(a, 'focus', () => show(i));
    });
    cleanup.push(() => anims.forEach((a) => a.cancel()));
  }

  // ---- Gallery viewer: photographs open full screen at a size they can carry (never beyond 1.5x their
  // real width), with previous/next, arrow keys and Escape. Focus returns to the photograph opened. ----
  function initLightbox() {
    const links = $$('a[data-lightbox]');
    if (!links.length) return;
    let dlg = $('dialog.lb');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'lb'; dlg.setAttribute('aria-label', 'Photograph viewer');
      dlg.innerHTML = '<img class="lb__img" alt=""><div class="lb__bar"><button type="button" data-lb="prev">Previous</button><span data-lb="count"></span><button type="button" data-lb="next">Next</button><button type="button" data-lb="close">Close</button></div>';
      document.body.append(dlg);
    }
    const im = $('.lb__img', dlg), count = $('[data-lb=count]', dlg);
    let i = 0, opener = null;
    const go = (k) => {
      i = (k + links.length) % links.length;
      const a = links[i], src = $('img', a);
      im.src = a.href; im.alt = src ? src.alt : '';
      im.style.setProperty('--mw', Math.round(+a.dataset.w * 1.5) + 'px');
      count.textContent = `${i + 1} of ${links.length}`;
      if (!reduce.matches) im.animate({ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' });
    };
    links.forEach((a, k) => on(a, 'click', (e) => { if (!a.hasAttribute('data-lightbox')) return; e.preventDefault(); opener = a; go(k); dlg.showModal(); $('[data-lb=close]', dlg).focus(); }));
    on(dlg, 'click', (e) => { const b = e.target.closest('[data-lb]'); if (e.target === dlg || (b && b.dataset.lb === 'close')) dlg.close(); else if (b && b.dataset.lb === 'next') go(i + 1); else if (b && b.dataset.lb === 'prev') go(i - 1); });
    on(dlg, 'keydown', (e) => { if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); });
    on(dlg, 'close', () => { if (opener) opener.focus(); });
    cleanup.push(() => { if (dlg.open) dlg.close(); });
  }


  // ---- Rev 4 homepage: the welded opening (an editorial cut between two stills; see motion.js) ----
  function initR4Hero() {
    const section = $('[data-r4-hero]');
    if (!section) return;
    const html = document.documentElement, skip = $('[data-r4-skip]', section), MP = window.MP;
    let tl = null, gate = 0, started = false;
    const settle = () => { clearTimeout(gate); started = true; html.classList.remove('r4-pending'); section.classList.remove('is-playing'); skip.hidden = true; };
    if (!html.classList.contains('r4-pending')) return; // seen this session, reduced motion, data saver or ?static
    if (!MP || !MP.weldCut || reduce.matches) { settle(); return; }
    const art = $('.r4-hero__art img', section);
    const need = [matchMedia('(max-width: 750px)').matches ? 'assets/rev4/weld-m.webp' : 'assets/rev4/weld.webp', art.currentSrc || art.src];
    const play = () => {
      if (started) return;
      started = true; clearTimeout(gate);
      try { sessionStorage.setItem('mp-open4', '1'); } catch (e) {}
      section.classList.add('is-playing'); html.classList.remove('r4-pending'); skip.hidden = false;
      tl = MP.weldCut(section).eventCallback('onComplete', () => { section.classList.remove('is-playing'); skip.hidden = true; });
      tl.play(0);
    };
    // slow connection: if both stills are not ready quickly, show the finished page instead
    gate = setTimeout(settle, 900);
    cleanup.push(() => { clearTimeout(gate); if (tl) tl.progress(1).kill(); settle(); });
    const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(ok, ok) : ok()); im.onerror = no; im.src = src; });
    Promise.all(need.map(load)).then(play, settle);
    const end = () => { if (tl && section.classList.contains('is-playing')) MP.gsap.to(tl, { progress: 1, duration: 0.45, ease: 'power2.out', overwrite: true }); };
    on(skip, 'click', end);
    on(window, 'keydown', (e) => { if (['Escape', 'ArrowDown', 'PageDown', ' '].includes(e.key)) end(); });
    on(window, 'wheel', end, { passive: true });
    on(window, 'touchmove', end, { passive: true });
    on(window, 'scroll', end, { passive: true });
    on(window, 'resize', () => { if (tl && section.classList.contains('is-playing')) tl.progress(1); });
  }

  // ---- Rev 4 services: one Marpet photograph seen through the MF symbol. Hover, focus or a first tap
  // chooses a service; the link still goes to the service page (a second tap on touch). ----
  function initR4Svc() {
    const box = $('[data-r4-svc]');
    if (!box) return;
    const items = $$('[data-r4-item]', box), images = $$('.r4-mark image', box), desc = $('[data-r4-desc]', box), link = $('[data-r4-link]', box);
    let cur = items.find((a) => a.classList.contains('is-on')) || items[0], want = cur, pointer = 'mouse', wasOn = false;
    const cache = new Map();
    const ready = (src) => {
      if (!cache.has(src)) cache.set(src, new Promise((ok) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(ok, ok) : ok()); im.onerror = ok; im.src = src; }));
      return cache.get(src);
    };
    const choose = (a) => {
      if (a === want) return;
      want = a;
      items.forEach((b) => b.classList.toggle('is-on', b === a));
      desc.textContent = a.dataset.lead;
      link.href = a.getAttribute('href'); link.textContent = 'View ' + a.dataset.short;
      ready(a.dataset.src).then(() => {
        if (want !== a || cur === a) return;
        cur = a;
        images.forEach((im, j) => {
          im.setAttribute('href', a.dataset.src);
          if (!reduce.matches) im.animate({ transform: ['translateY(9%)', 'none'], opacity: [0.45, 1] }, { duration: 380, delay: 35 * j, easing: 'cubic-bezier(.18,.68,.21,1)', fill: 'backwards' });
        });
      });
    };
    items.forEach((a) => {
      on(a, 'pointerenter', (e) => { if (e.pointerType === 'mouse') choose(a); });
      // a tap focuses the link before it clicks, so remember whether it was already chosen when the finger went down
      on(a, 'pointerdown', (e) => { pointer = e.pointerType; wasOn = want === a; });
      on(a, 'focus', () => choose(a));
      on(a, 'click', (e) => { if (pointer !== 'mouse' && !wasOn) { e.preventDefault(); e.stopPropagation(); choose(a); wasOn = true; } pointer = 'mouse'; }, true);
    });
  }

  // ---- Rev 4 gallery: projects along the conveyor rail. Native horizontal scrolling (swipe, trackpad),
  // previous/next buttons, arrow keys and mouse drag. Vertical scrolling is never taken over. ----
  function initR4Gallery() {
    const track = $('[data-r4-track]');
    if (!track) return;
    const prev = $('[data-r4-prev]'), next = $('[data-r4-next]'), status = $('[data-r4-status]'), cards = $$('.r4-card', track);
    const step = () => (cards[1] ? cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left : cards[0].getBoundingClientRect().width);
    const index = () => Math.round(track.scrollLeft / step());
    const last = () => Math.ceil((track.scrollWidth - track.clientWidth - 2) / step());
    let at = 0, settleT = 0; // the project we are moving to: repeated presses keep counting from it, not from mid-scroll
    const sync = () => { const max = track.scrollWidth - track.clientWidth - 2; prev.disabled = track.scrollLeft <= 2 && at <= 0; next.disabled = track.scrollLeft >= max && at >= last(); };
    const go = (dir) => {
      const i = Math.max(0, Math.min(Math.min(cards.length - 1, last()), at + dir));
      at = i;
      track.scrollTo({ left: i * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
      status.textContent = `Project ${i + 1} of ${cards.length}: ${$('figcaption a', cards[i]).textContent}`;
    };
    on(prev, 'click', () => go(-1));
    on(next, 'click', () => go(1));
    on(track, 'scroll', () => { clearTimeout(settleT); settleT = setTimeout(() => { at = index(); sync(); }, 160); sync(); }, { passive: true });
    cleanup.push(() => clearTimeout(settleT));
    on(window, 'resize', sync);
    on(track, 'keydown', (e) => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    // mouse drag: a real drag moves the photographs; a click still opens the viewer
    let drag = null, moved = false;
    on(track, 'pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, left: track.scrollLeft }; moved = false; });
    on(window, 'pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6 && !moved) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = drag.left - dx;
    });
    on(window, 'pointerup', () => {
      if (!drag) return;
      drag = null; track.classList.remove('is-dragging');
      if (moved) track.scrollTo({ left: index() * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    on(track, 'click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    on(track, 'dragstart', (e) => e.preventDefault());
    // a photograph that fails to load: say what it was, and let the caption's project page stand in for the viewer
    cards.forEach((c) => {
      const a = $('.r4-card__img', c), img = $('img', a), cap = $('figcaption a', c);
      const broken = () => {
        a.classList.add('is-broken'); a.href = cap.getAttribute('href'); a.removeAttribute('data-lightbox');
        a.setAttribute('aria-label', 'Photograph unavailable. Open the project: ' + cap.textContent);
      };
      if (img.complete && img.naturalWidth === 0 && img.currentSrc) broken(); else on(img, 'error', broken);
    });
    sync();
  }

  // ---- Services: the viewing frame crossfades to the selected service's photographs ----
  function initSvc() {
    const box = $('[data-svc]');
    if (!box) return;
    const items = $$('[data-svc-item]', box), slides = $$('[data-svc-slide]', box);
    let current = 0;
    items[0].classList.add('is-current');
    const show = (i) => {
      if (i === current) return;
      const A = slides[current], Bn = slides[i];
      items.forEach((el, k) => el.classList.toggle('is-current', k === i));
      Bn.classList.add('is-on'); A.classList.remove('is-on');
      if (!reduce.matches) {
        Bn.animate({ opacity: [0, 1] }, { duration: 320, easing: 'ease-out' });
        const bg = $('.svc__bg', Bn); if (bg) bg.animate({ transform: ['scale(1.05)', 'none'] }, { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }
      current = i;
    };
    items.forEach((el, i) => { on(el, 'pointerenter', () => show(i)); on(el, 'focus', () => show(i)); });
  }

  function initFilter() {
    const bar = $('[data-filter]');
    if (!bar) return;
    const cards = $$('[data-service]', $('[data-filter-list]'));
    const count = $('[data-filter-count]');
    const apply = (val) => {
      let n = 0;
      cards.forEach((c) => { const show = val === 'all' || c.dataset.service === val; c.hidden = !show; if (show) n++; });
      $$('button', bar).forEach((b) => b.setAttribute('aria-pressed', String(b.value === val)));
      if (window.MP) window.MP.ScrollTrigger.refresh();
      if (count) count.textContent = `${n} ${n === 1 ? 'project' : 'projects'} shown`;
    };
    on(bar, 'click', (e) => { const b = e.target.closest('button'); if (b) apply(b.value); });
    const pre = new URLSearchParams(location.search).get('service');
    apply(pre && $$('button', bar).some((b) => b.value === pre) ? pre : 'all');
  }

  function initReveal() {
    const els = $$('[data-reveal]');
    if (!els.length) return;
    if (reduce.matches || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    els.forEach((el) => io.observe(el));
    cleanup.push(() => io.disconnect());
  }

  // Enquiry form. Works without this script as an ordinary form post when an endpoint is set.
  // With it: inline validation, an error summary that takes focus, and an honest status message.
  function initForm() {
    const form = $('[data-enquiry]');
    if (!form) return;
    const status = $('[data-form-status]', form), summary = $('[data-error-summary]', form), list = $('ul', summary);
    const rules = {
      name: (v) => (v.trim().length < 2 ? 'Enter your name.' : ''),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email address, like name@example.co.uk.'),
      tel: (v) => (v.trim() && !/^[0-9 +()\-]{6,40}$/.test(v.trim()) ? 'Enter a phone number using digits only, or leave it empty.' : ''),
      message: (v) => (v.trim().length < 10 ? 'Tell us a little about the job (at least 10 characters).' : ''),
    };
    form.elements.ts.value = String(Date.now());
    const say = (kind, html) => { status.className = 'full form-status form-status--' + kind; status.innerHTML = html; status.hidden = false; status.focus(); };
    const check = (name) => {
      const el = form.elements[name], err = $('#' + el.id + '-err', form), msg = rules[name](el.value);
      err.textContent = msg; err.hidden = !msg;
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      return msg;
    };
    // errors clear while typing, never on blur: hiding a message as the pointer goes down would move the Send button from under it
    Object.keys(rules).forEach((n) => on(form.elements[n], 'input', () => { if (form.elements[n].hasAttribute('aria-invalid')) check(n); }));

    const q = new URLSearchParams(location.search);
    if (q.has('sent')) say('ok', '<b>Enquiry sent.</b> Marpet will come back to you.');
    else if (q.has('error')) say('bad', `<b>Your enquiry was not sent.</b> Please call ${$('.contact-card .big') ? $('.contact-card .big').textContent : 'us'} or email ${form.dataset.email}.`);

    on(form, 'submit', async (e) => {
      const errors = Object.keys(rules).map((n) => [n, check(n)]).filter((x) => x[1]);
      if (errors.length) {
        e.preventDefault();
        list.innerHTML = errors.map(([n, m]) => `<li><a href="#${form.elements[n].id}">${m}</a></li>`).join('');
        summary.hidden = false; summary.focus(); status.hidden = true;
        return;
      }
      summary.hidden = true;
      const f = form.elements;
      if (!form.getAttribute('action')) {
        // No sending service yet: hand the enquiry to the visitor's own email program rather than pretend.
        e.preventDefault();
        const line = (label, v) => (v.trim() ? [`${label}: ${v.trim()}`] : []);
        const body = [...line('Name', f.name.value), ...line('Company', f.company.value), ...line('Email', f.email.value), ...line('Phone', f.tel.value), ...line('Work', f.service.value), '', f.message.value.trim()].join('\n');
        const href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Website enquiry from ' + f.name.value)}&body=${encodeURIComponent(body)}`;
        say('info', `<b>Nothing has been sent yet.</b> This build has no sending service. <a href="${href}">Open your email program with this enquiry</a>, or call us.`);
        return;
      }
      e.preventDefault();
      const btn = $('button[type=submit]', form); btn.disabled = true;
      try {
        const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) { form.reset(); f.ts.value = String(Date.now()); say('ok', '<b>Enquiry sent.</b> Marpet will come back to you.'); }
        else if (res.status === 400 && data.errors) {
          list.innerHTML = Object.entries(data.errors).map(([n, m]) => `<li><a href="#${f[n] ? f[n].id : 'enquiry'}">${String(m).replace(/[<>&]/g, '')}</a></li>`).join('');
          summary.hidden = false; summary.focus();
        } else say('bad', `<b>Your enquiry was not sent.</b> Please call us or email ${form.dataset.email}.`);
      } catch (err) {
        say('bad', `<b>Your enquiry was not sent.</b> Check your connection and try again, or email ${form.dataset.email}.`);
      }
      btn.disabled = false;
    });
  }

  function initTest() {
    const viewers = $$('[data-viewer]:not([data-hero])');
    if (viewers.length) {
      // the 3D bundle and model load only when a viewer is close to the screen
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          import('./viewer.min.js').then((m) => e.target.isConnected && m.initViewer(e.target)).catch((err) => { e.target.dataset.error = String(err); });
        });
      }, { rootMargin: '300px' });
      viewers.forEach((v) => io.observe(v));
      cleanup.push(() => io.disconnect());
    }
    const bench = $('[data-bench]');
    if (bench) {
      const out = $('[data-bench-out]'), status = $('[data-bench-status]'), v = $('[data-interactive]');
      on(bench, 'click', async () => {
        if (!v.viewer || !v.classList.contains('is-loaded')) { status.textContent = 'Still loading the model. Try again in a moment.'; return; }
        bench.disabled = true;
        const r = await v.viewer.benchmark((s) => { status.textContent = 'Running: ' + s; });
        out.value = JSON.stringify(r, null, 1);
        status.textContent = `Done. ${r.rotate.fps} frames a second rotating, ${r.assembly.fps} assembling.`;
        bench.disabled = false;
      });
      on($('[data-bench-copy]'), 'click', async () => {
        out.select();
        try { await navigator.clipboard.writeText(out.value); status.textContent = 'Copied.'; } catch (e) { status.textContent = 'Select the text and copy it by hand.'; }
      });
    }
    $$('a.rplate').forEach((el) => on(el, 'pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    }));
  }

  function init() {
    document.documentElement.classList.add('js');
    if (window.MP) window.MP.init($('main'));
    initHero(); initR4Hero(); initR4Svc(); initR4Gallery(); initVideo(); initSvc(); initSvx(); initLightbox(); initFilter(); initReveal(); initForm(); initTest();
  }
  init();
})();
