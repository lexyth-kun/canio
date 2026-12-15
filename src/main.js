import '@fontsource-variable/playfair-display/wght.css';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles/main.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SERIES, waLink, seriesMessage, GENERAL_MESSAGE } from './data/series.js';
import { Stage } from './stage/Stage.js';
import { Callouts } from './ui/callouts.js';
import { initMitraForm } from './ui/form.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');

// ------------------------------------------------------------------ gerak
const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
const stored = (() => {
  try {
    return localStorage.getItem('canio-motion');
  } catch {
    return null;
  }
})();
let motionOn = stored ? stored === 'on' : !reduceMq.matches;
let lenis = null;

function createLenis() {
  if (lenis) return;
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
}
gsap.ticker.add((t) => lenis?.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

const toggleBtn = $('[data-motion-toggle]');
function applyMotion(on, persist = false) {
  motionOn = on;
  root.classList.toggle('motion-off', !on);
  stage?.setMotion(on);
  toggleBtn.setAttribute('aria-pressed', String(!on));
  toggleBtn.querySelector('.motion-toggle__label').textContent = on ? 'Jeda gerak' : 'Putar gerak';
  toggleBtn.setAttribute('aria-label', on ? 'Jeda animasi dan gerak latar' : 'Putar kembali animasi');
  if (on) createLenis();
  else if (lenis) {
    lenis.destroy();
    lenis = null;
  }
  if (persist) {
    try {
      localStorage.setItem('canio-motion', on ? 'on' : 'paused');
    } catch {
      /* mode privat */
    }
  }
}
toggleBtn.addEventListener('click', () => applyMotion(!motionOn, true));

// ------------------------------------------------------------------ panggung 3D
const stageEl = $('[data-stage]');
const canvas = $('[data-canvas]');
let stage = new Stage({ canvas, container: stageEl, series: SERIES });
if (!stage.init()) {
  stage = null;
  root.classList.add('no-webgl');
  const fb = $('[data-fallback]');
  const img = Object.assign(document.createElement('img'), { width: 720, height: 1080, alt: '', crossOrigin: 'anonymous' });
  img.dataset.fallbackImg = '';
  fb.appendChild(img);
  fb.hidden = false;
}
applyMotion(motionOn);

const callouts = new Callouts({ svg: $('[data-lines]'), root: $('[data-breakdown]'), stage });

// ------------------------------------------------------------------ UI seri aktif
const chips = $$('[data-chips] .chip');
const els = {
  index: $('[data-active-index]'),
  name: $('[data-active-name]'),
  wa: $('[data-active-wa]'),
  live: $('[data-live]'),
  bdIndex: $('[data-bd-index]'),
  bdName: $('[data-bd-name]'),
  bdSub: $('[data-bd-sub]'),
  bdFabric: $('[data-bd-fabric]'),
  bdModest: $('[data-bd-modest]'),
  fallbackImg: $('[data-fallback-img]'),
  waFloat: $('[data-wa-float]'),
  plinth: $('[data-plinth-label]'),
  breakdown: $('[data-breakdown]'),
};
let active = 0;

function renderActive(i, announce = true) {
  active = i;
  const s = SERIES[i];
  const idx = `${s.index} / ${String(SERIES.length).padStart(2, '0')}`;
  els.index.textContent = idx;
  els.name.textContent = s.name;
  els.wa.href = waLink(seriesMessage(s));
  els.wa.setAttribute('aria-label', `Tanya harga grosir ${s.name} lewat WhatsApp`);
  els.waFloat.href = waLink(seriesMessage(s));
  els.bdIndex.textContent = idx;
  els.bdName.textContent = s.name;
  els.bdSub.textContent = s.silhouette;
  els.bdFabric.textContent = s.fabric;
  els.bdModest.textContent = s.modest;
  callouts.setAnchors(s.anchors);
  if (!stage && els.fallbackImg) {
    els.fallbackImg.src = s.img;
    els.fallbackImg.alt = `${s.name}: ${s.silhouette}`;
  }
  chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
  const chip = chips[i];
  const rail = chip?.parentElement;
  if (rail && rail.scrollWidth > rail.clientWidth) {
    const delta = chip.getBoundingClientRect().left - rail.getBoundingClientRect().left;
    const left = rail.scrollLeft + delta - (rail.clientWidth - chip.offsetWidth) / 2;
    rail.scrollTo({ left, behavior: motionOn ? 'smooth' : 'auto' });
  }
  if (announce) els.live.textContent = `Seri aktif: ${s.name}, ${i + 1} dari ${SERIES.length}.`;
  if (motionOn) {
    gsap.fromTo([els.name, els.bdName], { autoAlpha: 0.2, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
  }
}

function go(i, source) {
  const k = ((i % SERIES.length) + SERIES.length) % SERIES.length;
  if (stage) stage.setActive(k, source);
  renderActive(k);
}
if (stage) stage.onActive = (k) => renderActive(k);

chips.forEach((c) => c.addEventListener('click', () => go(Number(c.dataset.index), 'chip')));
$$('[data-prev]').forEach((b) => b.addEventListener('click', () => go(active - 1, 'arrow')));
$$('[data-next]').forEach((b) => b.addEventListener('click', () => go(active + 1, 'arrow')));
window.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const t = e.target;
  if (t && (t.closest('input, textarea, select') || t.isContentEditable)) return;
  const r = $('#atelier').getBoundingClientRect();
  if (r.bottom < window.innerHeight * 0.5 || r.top > 0) return;
  e.preventDefault();
  go(active + (e.key === 'ArrowRight' ? 1 : -1), 'key');
});
renderActive(0, false);

// ------------------------------------------------------------------ frame hook
const plinthPt = { x: 0, y: 0 };
if (stage) {
  stage.onFrame = () => {
    callouts.update();
    stage.projectPlinth(plinthPt);
    els.plinth.style.left = `${plinthPt.x.toFixed(1)}px`;
    els.plinth.style.top = `${plinthPt.y.toFixed(1)}px`;
  };
  // Render hanya saat panggung terlihat.
  new IntersectionObserver(
    ([en]) => (en.isIntersecting ? stage.start() : stage.stop()),
    { rootMargin: '80px 0px' },
  ).observe(stageEl);
} else {
  gsap.ticker.add(() => callouts.update());
}

// ------------------------------------------------------------------ intro
const introTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
if (motionOn) {
  introTl
    .from('.hero__title .line > *', { yPercent: 110, duration: 1.1, stagger: 0.12 }, 0.15)
    .from('.hero .eyebrow, .hero__lede, .hero__bar, .hero__hint, .nav__pill', { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.06 }, 0.3)
    .from('.kinetic__row', { autoAlpha: 0, duration: 1.6, ease: 'power2.out' }, 0);
  if (stage) introTl.to(stage.state, { intro: 1, duration: 2.2, ease: 'power2.out' }, 0.1);
} else if (stage) {
  stage.state.intro = 1;
}

// ------------------------------------------------------------------ scroll: atelier -> bedah seri
const bd = els.breakdown;
const master = gsap.timeline({
  defaults: { ease: 'none' },
  scrollTrigger: {
    trigger: '#atelier',
    start: 'top top',
    end: 'bottom bottom',
    scrub: motionOn ? 0.7 : true,
    invalidateOnRefresh: true,
    onUpdate(self) {
      const on = self.progress > 0.2;
      bd.setAttribute('aria-hidden', String(!on));
      bd.inert = !on;
      root.classList.toggle('in-breakdown', on);
    },
  },
});
if (stage) master.to(stage.state, { focus: 1, duration: 0.24, ease: 'power1.inOut' }, 0.07);
master
  .to('.hero__head', { yPercent: -40, autoAlpha: 0, duration: 0.12 }, 0.05)
  .to('.hero__lede, .hero__bar, .hero__hint, [data-plinth-label]', { autoAlpha: 0, y: 28, duration: 0.1 }, 0.05)
  .fromTo('.breakdown__head', { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.22)
  .to(callouts.progress, { fabric: 1, duration: 0.13 }, 0.33)
  .to(callouts.progress, { modest: 1, duration: 0.13 }, 0.48)
  .to(callouts.progress, { pack: 1, duration: 0.13 }, 0.63)
  .fromTo('.breakdown__note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.76)
  .fromTo('.kinetic__row--a', { xPercent: 0 }, { xPercent: -34, duration: 1 }, 0)
  .fromTo('.kinetic__row--b', { xPercent: 0 }, { xPercent: 26, duration: 1 }, 0)
  .fromTo('.kinetic', { '--k-stroke': 0 }, { '--k-stroke': 1, duration: 0.25 }, 0.1)
  .to({}, { duration: 0.08 }, 0.92);

// ------------------------------------------------------------------ section reveals
if (motionOn) {
  gsap.set('.reveal', { autoAlpha: 0, y: 28 });
  ScrollTrigger.batch('.reveal', {
    start: 'top 88%',
    once: true,
    onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', overwrite: true }),
  });
}

// ------------------------------------------------------------------ navigasi & tombol
function scrollToTarget(target) {
  const y = target === '#atelier' ? 0 : $(target);
  if (lenis) lenis.scrollTo(y, { offset: target === '#atelier' ? 0 : -12, duration: 1.4 });
  else if (y === 0) window.scrollTo({ top: 0, behavior: 'auto' });
  else y?.scrollIntoView({ behavior: 'auto', block: 'start' });
}
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (href.length < 2 || !$(href)) return;
    e.preventDefault();
    scrollToTarget(href);
    if (href !== '#atelier') history.replaceState(null, '', href);
    else history.replaceState(null, '', ' ');
  }),
);
$$('.card__stage').forEach((b) =>
  b.addEventListener('click', () => {
    go(Number(b.dataset.index), 'card');
    scrollToTarget('#atelier');
  }),
);

// Tombol WA melayang: muncul setelah hero, sembunyi saat formulir mitra terlihat.
const waFloat = els.waFloat;
ScrollTrigger.create({
  trigger: '#atelier',
  start: 'top+=40% top',
  endTrigger: '#mitra',
  end: 'top 80%',
  onToggle: (self) => waFloat.classList.toggle('is-on', self.isActive),
});
$('.card--more .btn')?.setAttribute('href', waLink(GENERAL_MESSAGE));

// Navigasi seri di katalog: tandai seri yang sedang terlihat.
const snavLinks = $$('.snav__link');
$$('.card[data-series]').forEach((card, i) =>
  ScrollTrigger.create({
    trigger: card,
    start: 'top 60%',
    end: 'bottom 40%',
    onToggle: (self) => {
      if (!self.isActive) return;
      snavLinks.forEach((l, k) => l.classList.toggle('is-current', k === i));
      const rail = snavLinks[i].parentElement;
      if (rail.scrollWidth > rail.clientWidth) {
        rail.scrollTo({ left: snavLinks[i].offsetLeft - 16, behavior: motionOn ? 'smooth' : 'auto' });
      }
    },
  }),
);

initMitraForm($('[data-mitra-form]'));

// Nav lebih pekat saat melintas di atas seksi gelap (mitra & footer).
ScrollTrigger.create({
  trigger: '#mitra',
  start: 'top 70px',
  endTrigger: 'body',
  end: 'bottom bottom',
  onToggle: (self) => $('[data-nav]').classList.toggle('nav--solid', self.isActive),
});

// Refresh setelah font & gambar siap supaya posisi trigger akurat.
document.fonts?.ready.then(() => ScrollTrigger.refresh());
window.addEventListener('load', () => ScrollTrigger.refresh());
