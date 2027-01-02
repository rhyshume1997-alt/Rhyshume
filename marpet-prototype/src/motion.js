// Motion for the site, built on GSAP and ScrollTrigger. Deliberately restrained: one short opening on
// the homepage, then gentle reveals and slow photographic parallax. Nothing is pinned, nothing waits.
// Everything here is decoration over content that is already in the page: with reduced motion, or
// without this script, the pages read normally.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let ctx = null;

// Section headings, eyebrows and leads rise a little into place, once.
function reveals(root) {
  root.querySelectorAll('.section .eyebrow, .section h2:not(.visually-hidden), .page-head .lead, .cta h2').forEach((el) => {
    gsap.from(el, { y: 16, autoAlpha: 0, duration: 0.7, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  root.querySelectorAll('.gallery figure, .grid > li, .customers li, .team .member, .process__item').forEach((el, i) => {
    gsap.from(el, { y: 28, autoAlpha: 0, duration: 0.7, ease: 'power2.out', delay: (i % 3) * 0.06, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
}

// Photographs move a touch slower than the page.
function photos(root) {
  root.querySelectorAll('.beamed img, .page-head__media img').forEach((img) => {
    gsap.fromTo(img, { yPercent: -4, scale: 1.08 }, { yPercent: 4, scale: 1.08, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

// Page headers: the photograph settles from a slight push-in, then drifts slower than the page.
function heads(root) {
  root.querySelectorAll('.ph-scene').forEach((sc) => {
    const img = sc.querySelector('.ph-scene__img');
    gsap.fromTo(img, { scale: 1.1 }, { scale: 1.02, duration: 2.2, ease: 'power3.out' });
    gsap.to(img, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: sc.parentElement, start: 'top top', end: 'bottom top', scrub: true } });
  });
}

// Film bands: the picture drifts slowly behind the copy. Same for footage or a photograph.
function bands(root) {
  root.querySelectorAll('[data-film-band]').forEach((band) => {
    gsap.fromTo(band.querySelector('.film-band__media'), { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

// Our Work: the soft backdrop drifts slowly; the photograph settles in once as it arrives.
function work(root) {
  root.querySelectorAll('.wk').forEach((el) => {
    gsap.fromTo(el.querySelector('.wk__bg img'), { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from(el.querySelector('.wk__frame'), { autoAlpha: 0, y: 30, duration: 0.9, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
    gsap.from(el.querySelector('.wk__frame .m, .wk__frame img'), { scale: 1.08, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
  });
}

// ---- Homepage opening, from Marpet photographs: about 4 seconds, on the first visit only ----
// Close on brushed steel, out of focus, pulling sharp as a light crosses it; dissolve to the Marpet plate;
// dissolve and pull back to the production hall. The headline is not held back for any of it.
export function opening(section) {
  const q = (s) => section.querySelector(s);
  const macro = q('[data-shot=macro]'), frame = q('[data-shot=frame]'), hall = q('[data-shot=hall]'), light = q('.fx__light');
  const mi = macro.querySelector('.m'), fi = frame.querySelector('.m'), hi = hall.querySelector('.shot__img .m'), hb = hall.querySelector('.shot__bg img');
  gsap.set(macro, { autoAlpha: 1 }); gsap.set([frame, hall], { autoAlpha: 0 });
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.fromTo(mi, { scale: 1.5, xPercent: 8, filter: 'blur(8px) brightness(0.5) contrast(1.25)' }, { scale: 1.32, xPercent: -8, duration: 1.9, ease: 'sine.inOut' }, 0)
    .to(mi, { filter: 'blur(0px) brightness(1.18) contrast(1.25)', duration: 0.9, ease: 'power2.out' }, 0.05)
    .fromTo(light, { xPercent: -120, autoAlpha: 0 }, { xPercent: 120, autoAlpha: 1, duration: 1.9, ease: 'sine.inOut' }, 0.1)
    .to(frame, { autoAlpha: 1, duration: 0.55, ease: 'power1.inOut' }, 1.45)
    .fromTo(fi, { scale: 1.4, xPercent: 5, filter: 'contrast(1.2) brightness(1.1)' }, { scale: 1.12, xPercent: 0, filter: 'contrast(1.2) brightness(1.1)', duration: 1.4, ease: 'power2.inOut' }, 1.45)
    .to(hall, { autoAlpha: 1, duration: 0.7, ease: 'power1.inOut' }, 2.55)
    .fromTo(hi, { scale: 1.5 }, { scale: 1.04, duration: 1.6, ease: 'power3.out' }, 2.55)
    .fromTo(hb, { scale: 1.8 }, { scale: 1.2, duration: 1.6, ease: 'power3.out' }, 2.55)
    .to(light, { autoAlpha: 0.35, duration: 0.8 }, 2.7);
  return tl;
}

// Rev 3 scroll moments, each used once: the installed-on-site photograph starts as a close detail of the
// conveyor's side frame and widens to the whole installation as it comes up the screen; Our Work
// photographs are uncovered upward from their bottom edge, like a sheet lifting.
function fabrication(root) {
  const wide = root.querySelector('.process__item:nth-child(3) .process__media .m');
  if (wide) gsap.fromTo(wide, { scale: 1.85 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: wide.parentElement, start: 'top 95%', end: 'center 45%', scrub: 0.4 } });
  root.querySelectorAll('.ex__img').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
}

// ---- Homepage opening, Rev 3: the page is fabricated from a real Marpet steel panel (about 3.3 s) ----
// IMG_0272 is the brushed side panel of a Marpet belt conveyor. The camera starts close on the panel's
// fold edge, out of focus, with only a lit strip of steel visible. Light travels across the grain
// (with footage in the home-weld slot, the weld plays here). A highlight then runs along the real
// edge and the picture opens up behind it. The camera pulls back to the whole conveyor end, the
// frame settles, and the fold edge carries on to the left as the line the headline stands on.
// Everything is measured from the settled layout, so the last frame is exactly the static page.
export function forge(section, { weld = false } = {}) {
  const q = (s) => section.querySelector(s);
  const stage = q('.forge__stage'), photo = q('.forge__photo'), seam = q('.forge__seam'), head = q('.forge__head');
  const light = q('.forge__light'), sheen = q('.forge__sheen'), rise = q('.forge__rise'), below = q('.forge__below'), cap = q('.forge__cap');
  const vid = weld ? q('.forge__weld') : null;
  const mobile = matchMedia('(max-width: 899px)').matches;
  const parts = [stage, photo, seam, head, light, rise, below, cap, vid].filter(Boolean);
  gsap.set(parts, { clearProps: 'all' });
  document.documentElement.classList.remove('forge-pending');
  const S = section.getBoundingClientRect(), SG = stage.getBoundingClientRect(), P = photo.getBoundingClientRect(), L = seam.getBoundingClientRect();
  const W = SG.width, H = SG.height;
  const fx = P.left - SG.left, fy = P.top - SG.top, fw = P.width, fh = P.height;
  const square = matchMedia('(max-width: 599px)').matches;   // phones use the square crop of the same panel
  const EDGE = square ? 0.414 : 0.435, OX = square ? 0.55 : 0.53;
  const ox = fx + fw * OX, oy = fy + fh * EDGE;
  const Z = mobile ? 2.2 : 2.6, k = H / 830;
  const settled = { l: L.left - S.left, w: L.width, t: L.top - S.top };
  const st = { z: Z, dx: W * (mobile ? 0.5 : 0.52) - ox, dy: H * (mobile ? 0.42 : 0.47) - oy, band: 0, head: 0, open: 1, settle: 0, blur: 9, bright: 0.45 };
  let finished = false;
  const draw = () => {
    if (finished) return;
    photo.style.transform = `translate(${st.dx}px, ${st.dy}px) scale(${st.z})`;
    photo.style.filter = st.blur > 0.05 || Math.abs(st.bright - 1) > 0.005 ? `blur(${st.blur}px) brightness(${st.bright})` : 'none';
    const e = oy + st.dy, o = 1 - st.open;
    const Lx = fx * o, Ty = fy * o, Rx = W - (W - (fx + fw)) * o, By = H - (H - (fy + fh)) * o;
    const hx = Lx + (Rx - Lx) * st.head, b = st.band;
    stage.style.clipPath = st.head >= 1
      ? `polygon(${Lx}px ${Ty}px, ${Rx}px ${Ty}px, ${Rx}px ${By}px, ${Lx}px ${By}px)`
      : `polygon(${Lx}px ${Ty}px, ${hx}px ${Ty}px, ${hx}px ${e - b}px, ${Rx}px ${e - b}px, ${Rx}px ${e + b}px, ${hx}px ${e + b}px, ${hx}px ${By}px, ${Lx}px ${By}px)`;
    const sl = settled.l * st.settle, sw = st.settle > 0 ? W + (settled.w - W) * st.settle : Math.max(0, hx - 0);
    seam.style.left = sl + 'px'; seam.style.width = sw + 'px'; seam.style.top = (e + (SG.top - S.top)) + 'px';
  };
  gsap.set(rise, { yPercent: 108 }); gsap.set([below, cap], { autoAlpha: 0 }); gsap.set(light, { autoAlpha: 0 });
  if (vid) gsap.set(vid, { autoAlpha: 0 });
  draw();
  const tl = gsap.timeline({ paused: true, onUpdate: draw, });
  // 1. raw material: a lit strip of brushed steel along the fold edge, pulling into focus
  tl.to(st, { band: 46 * k, duration: 0.5, ease: 'power2.out' }, 0)
    .to(st, { blur: 2.5, bright: 0.8, duration: 0.5, ease: 'power1.out' }, 0)
  // 2. light reaches the steel (or the weld plays, when real footage is supplied)
    .to(light, { autoAlpha: 1, duration: 0.35, ease: 'power1.out' }, 0.35)
    .fromTo(light, { xPercent: -28 }, { xPercent: 22, duration: 1.2, ease: 'sine.inOut' }, 0.35)
    .to(st, { blur: 0, bright: 1.06, duration: 0.6, ease: 'power2.out' }, 0.5)
    .to(st, { band: 64 * k, duration: 0.7, ease: 'sine.inOut' }, 0.5);
  if (vid) tl.to(vid, { autoAlpha: 1, duration: 0.3 }, 0.45).to(vid, { autoAlpha: 0, duration: 0.4 }, 2.0);
  // 3. the seam runs along the real edge and the picture opens behind it
  tl.to(head, { autoAlpha: 1, duration: 0.15 }, 1.15)
    .to(st, { head: 1, duration: 1.0, ease: 'power1.inOut' }, 1.15)
    .to(head, { autoAlpha: 0, duration: 0.2 }, 2.05)
    .to(light, { autoAlpha: 0, duration: 0.6 }, 1.9)
  // 4. pull back to the finished conveyor end; the frame settles into the page
    .to(st, { z: 1, dx: 0, dy: 0, open: 0, settle: 1, bright: 1, duration: 0.95, ease: 'power3.inOut' }, 2.1)
  // 5. the headline rises from behind the edge; the rest follows; a reflection crosses the panel
    .to(rise, { yPercent: 0, duration: 0.6, ease: 'power3.out' }, 2.62)
    .to(below, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', startAt: { y: 12 } }, 2.8)
    .to(cap, { autoAlpha: 1, duration: 0.4 }, 2.95)
    .fromTo(sheen, { '--sx': '-120%' }, { '--sx': '420%', duration: 0.9, ease: 'power1.inOut' }, 2.55)
  // hand the settled frame back to the stylesheet, so it stays responsive afterwards
    .call(() => { draw(); finished = true; [stage, photo, seam].forEach((el) => el.removeAttribute('style')); }, null, 3.45);
  return tl;
}


// ---- Rev 4 design study: the steel emblem ----
// The opening is an editorial cut between two stills, not footage: the weld close-up (weld.webp) holds for a
// moment, then cuts to the emblem (logo.webp) framed so the weld at the foot of its first bar sits where the
// close-up's bead was, and the camera pulls back to the finished hero. No spark or arc is drawn.
const WELD = { x: 838 / 1902, y: 530 / 827, len: 897 / 1902, ang: -3.3 }; // the bead in weld.webp, as fractions
const EMB = { x: 600 / 1586, y: 834 / 992, len: 212 / 1586, ang: -7.6 }; // the weld at the foot of the first bar in logo.webp
const pct = (v, d) => { const m = /(-?[\d.]+)%/.exec(v || ''); return m ? +m[1] / 100 : d; };
function cover(bw, bh, iw, ih, px, py) { const k = Math.max(bw / iw, bh / ih), w = iw * k, h = ih * k; return { x: (bw - w) * px, y: (bh - h) * py, w, h }; }
export function weldCut(section) {
  const open = section.querySelector('.r4-open'), weld = open.querySelector('.r4-open__weld'), emb = open.querySelector('.r4-open__emb');
  const art = section.querySelector('.r4-hero__art img'), sr = section.getBoundingClientRect(), ar = art.getBoundingClientRect();
  const phone = matchMedia('(max-width: 750px)').matches;
  // where the finished emblem is drawn (object-fit: cover inside the art box), relative to the section
  const op = getComputedStyle(art).objectPosition.split(' ');
  const e = cover(ar.width, ar.height, 1586, 992, pct(op[0], 0.5), pct(op[1], 0.5)); e.x += ar.left - sr.left; e.y += ar.top - sr.top;
  // the weld close-up fills the section the same way the stylesheet frames it
  const w = cover(sr.width, sr.height, 1902, 827, phone ? 0.72 : 0.6, phone ? 0.5 : 0.52);
  const push = 1.07, T = { x: w.x + WELD.x * w.w, y: w.y + WELD.y * w.h };
  const O = { x: EMB.x * e.w, y: EMB.y * e.h }; // the emblem's weld, in the emblem layer's own pixels
  const s0 = Math.min((WELD.len * w.w * push) / (EMB.len * e.w), phone ? 3.6 : 3.2);
  gsap.set(weld, { left: w.x, top: w.y, width: w.w, height: w.h, inset: 'auto', backgroundSize: '100% 100%', transformOrigin: `${WELD.x * 100}% ${WELD.y * 100}%`, autoAlpha: 0 });
  gsap.set(emb, { left: e.x, top: e.y, width: e.w, height: e.h, transformOrigin: `${O.x}px ${O.y}px`, x: T.x - (e.x + O.x), y: T.y - (e.y + O.y), scale: s0, rotation: WELD.ang - EMB.ang, autoAlpha: 0 });
  const lines = section.querySelectorAll('.r4-line > span'), rest = section.querySelectorAll('.r4-hero__lead, .r4-hero__link');
  const tl = gsap.timeline({ paused: true, defaults: { overwrite: 'auto' } });
  tl.set(section.querySelector('.r4-hero__text'), { autoAlpha: 1 }, 0)
    .set(lines, { yPercent: 108 }, 0).set(rest, { autoAlpha: 0, y: 14 }, 0)
    .to(weld, { autoAlpha: 1, duration: 0.45, ease: 'power1.out' }, 0)
    .fromTo(weld, { scale: 1 }, { scale: push, duration: 1.2, ease: 'sine.inOut' }, 0)
    // the cut, on the weld
    .set(weld, { autoAlpha: 0 }, 1.2).set(emb, { autoAlpha: 1 }, 1.2)
    .to(emb, { x: 0, y: 0, scale: 1, rotation: 0, duration: 1.65, ease: 'expo.inOut' }, 1.2)
    .to(lines, { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.09 }, 2.4)
    .to(rest, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.08 }, 2.65)
    // the emblem has landed exactly on the page's own image: let the page show through, then hand over
    .set(open, { backgroundColor: 'transparent' }, 2.86)
    .to(emb, { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, 2.9)
    .call(() => { [weld, emb, open, section.querySelector('.r4-hero__text'), ...lines, ...rest].forEach((el) => el.removeAttribute('style')); }, null, 3.35);
  return tl;
}

// Scroll: the emblem settles slightly closer as the page leaves it; the weld detail drifts; the mask's pieces
// come together once; a light passes along the nameplate. Projects only move when someone browses them.
function steel(root) {
  const hero = root.querySelector('.r4-hero');
  if (!hero) return;
  gsap.to(hero.querySelector('.r4-hero__art img'), { scale: 1.046, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  const macro = root.querySelector('.r4-weld__macro');
  if (macro) gsap.fromTo(macro.querySelector('img'), { yPercent: 0 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: macro, start: 'top bottom', end: 'bottom top', scrub: true } });
  const mark = root.querySelector('.r4-mark');
  if (mark) gsap.from(mark.querySelectorAll('.r4-mark__piece'), { y: 90, autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: mark, start: 'top 82%', once: true } });
  root.querySelectorAll('.r4-svc__head h2, .r4-weld__story h2, .r4-work__head h2, .r4-more h2').forEach((el) => {
    gsap.from(el, { y: 26, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  root.querySelectorAll('.r4-svc__list li, .r4-steps li').forEach((el, i) => {
    gsap.from(el, { y: 14, autoAlpha: 0, duration: 0.6, ease: 'power2.out', delay: (i % 7) * 0.04, scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
  });
  root.querySelectorAll('.r4-card').forEach((el, i) => {
    gsap.from(el, { autoAlpha: 0, duration: 0.8, ease: 'power1.out', delay: Math.min(i, 3) * 0.08, scrollTrigger: { trigger: el.closest('.r4-work'), start: 'top 75%', once: true } });
  });
  const plate = root.querySelector('.r4-plate');
  if (plate && !matchMedia('(max-width: 750px)').matches) gsap.fromTo(plate, { '--glint': '-106%' }, { '--glint': '169%', ease: 'none', scrollTrigger: { trigger: plate, start: 'top 90%', end: 'bottom 30%', scrub: true } });
  const info = root.querySelector('.r4-plate__info');
  if (info && matchMedia('(max-width: 750px)').matches) gsap.from(info, { y: 30, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: info, start: 'top 90%', once: true } });
}

export function init(root = document) {
  kill();
  if (reduce.matches) return;
  document.documentElement.classList.add('has-motion');
  ctx = gsap.context(() => { reveals(root); photos(root); work(root); heads(root); bands(root); fabrication(root); steel(root); });
  ScrollTrigger.refresh();
}
export function kill() {
  if (ctx) { ctx.revert(); ctx = null; }
}
// For frame-by-frame capture: stop GSAP's own clock and step it by hand.
export function manualClock() { gsap.ticker.remove(gsap.updateRoot); let t = gsap.ticker.time; return (dt) => { t += dt; gsap.updateRoot(t); ScrollTrigger.update(); }; }

window.MP = { init, kill, manualClock, opening, forge, weldCut, gsap, ScrollTrigger };
