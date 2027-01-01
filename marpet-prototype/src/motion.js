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

export function init(root = document) {
  kill();
  if (reduce.matches) return;
  document.documentElement.classList.add('has-motion');
  ctx = gsap.context(() => { reveals(root); photos(root); work(root); heads(root); bands(root); fabrication(root); });
  ScrollTrigger.refresh();
}
export function kill() {
  if (ctx) { ctx.revert(); ctx = null; }
}
// For frame-by-frame capture: stop GSAP's own clock and step it by hand.
export function manualClock() { gsap.ticker.remove(gsap.updateRoot); let t = gsap.ticker.time; return (dt) => { t += dt; gsap.updateRoot(t); ScrollTrigger.update(); }; }

window.MP = { init, kill, manualClock, opening, forge, gsap, ScrollTrigger };
