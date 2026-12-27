import '@fontsource-variable/playfair-display/wght.css';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/dm-sans/wght.css';
import './styles/main.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SERIES, CATALOG, waLink, seriesMessage, GENERAL_MESSAGE } from './data/series.js';
import { Stage } from './stage/Stage.js';
import { Kain } from './stage/Kain.js';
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
let kain = null;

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
  if (kain) kain.motion = on;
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
const N = SERIES.length;
const ring = SERIES.map((g) => ({ id: g.id, img: g.items[0].img }));
let stage = new Stage({ canvas, container: stageEl, series: ring });
if (!stage.init()) {
  stage = null;
  root.classList.add('no-webgl');
  const fb = $('[data-fallback]');
  const img = Object.assign(document.createElement('img'), { width: 800, height: 1240, alt: '', crossOrigin: 'anonymous' });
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
  bdColors: $('[data-bd-colors]'),
  bdColorsLabel: $('[data-bd-colors-label]'),
  bdFabric: $('[data-bd-fabric]'),
  bdModest: $('[data-bd-modest]'),
  bdPack: $('[data-bd-pack]'),
  fallbackImg: $('[data-fallback-img]'),
  waFloat: $('[data-wa-float]'),
  plinth: $('[data-plinth-label]'),
  breakdown: $('[data-breakdown]'),
};
let active = 0;
const variant = SERIES.map(() => 0); // warna terpilih tiap seri

function colorDot(hex) {
  const dot = document.createElement('span');
  dot.className = 'swatch';
  dot.style.setProperty('--sw', hex);
  dot.setAttribute('aria-hidden', 'true');
  return dot;
}

function colorButtons(el, items, current, pick) {
  if (items.length === 1) {
    const t = document.createElement('span');
    t.className = 'color color--static';
    t.append(colorDot(items[0].hex), items[0].label);
    el.replaceChildren(t);
    return;
  }
  el.replaceChildren(
    ...items.map((v, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'color';
      b.setAttribute('aria-pressed', String(k === current));
      b.append(colorDot(v.hex), v.label);
      b.addEventListener('click', () => pick(k));
      return b;
    }),
  );
}
function centerIn(rail, b) {
  if (b && rail.scrollWidth > rail.clientWidth) {
    rail.scrollTo({ left: b.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2, behavior: motionOn ? 'smooth' : 'auto' });
  }
}
function renderColors(g) {
  els.bdColorsLabel.textContent = g.items.length > 1 ? 'Pilih warna' : 'Warna';
  colorButtons(els.bdColors, g.items, variant[active], pickColor);
}

// Isi bagian detail mengikuti warna yang dipilih.
function renderDetail() {
  const g = SERIES[active];
  const s = g.items[variant[active]];
  els.waFloat.href = waLink(seriesMessage(g, variant[active] ? s.label : ''));
  els.bdSub.textContent = g.silhouette;
  els.bdFabric.textContent = g.fabric;
  els.bdModest.textContent = g.modest;
  els.bdPack.textContent = g.pack;
  callouts.setAnchors(s.anchors);
  if (!stage && els.fallbackImg) {
    els.fallbackImg.src = s.img;
    els.fallbackImg.alt = `${g.name} warna ${s.label} pada manekin`;
  }
  [...els.bdColors.querySelectorAll('button')].forEach((b, k) => b.setAttribute('aria-pressed', String(k === variant[active])));
}

function pickColor(k, announce = true) {
  variant[active] = k;
  const s = SERIES[active].items[k];
  stage?.setImage(SERIES[active].id, s.img);
  renderDetail();
  centerIn(els.bdColors, els.bdColors.children[k]);
  if (announce) els.live.textContent = `Warna ${s.label} dipilih.`;
}

function renderActive(i, announce = true) {
  active = i;
  const g = SERIES[i];
  const idx = `${g.index} / ${String(N).padStart(2, '0')}`;
  els.index.textContent = idx;
  els.name.textContent = g.name;
  els.wa.href = waLink(seriesMessage(g));
  els.wa.setAttribute('aria-label', `Tanya harga grosir ${g.name} lewat WhatsApp`);
  els.bdIndex.textContent = idx;
  els.bdName.textContent = g.name;
  renderColors(g);
  renderDetail();
  chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
  const chip = chips[i];
  const rail = chip?.parentElement;
  if (rail && rail.scrollWidth > rail.clientWidth) {
    const delta = chip.getBoundingClientRect().left - rail.getBoundingClientRect().left;
    const left = rail.scrollLeft + delta - (rail.clientWidth - chip.offsetWidth) / 2;
    rail.scrollTo({ left, behavior: motionOn ? 'smooth' : 'auto' });
  }
  if (announce) els.live.textContent = `Seri aktif: ${g.name}, ${i + 1} dari ${N}.`;
  if (motionOn) {
    gsap.fromTo([els.name, els.bdName], { autoAlpha: 0.2, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
  }
}

function go(i, source) {
  const k = ((i % N) + N) % N;
  if (stage) {
    // Putar ke panel terdekat yang memuat seri itu.
    let step = (((i - stage.active) % N) + N) % N;
    if (step > N / 2) step -= N;
    stage.setActive(stage.active + step, source);
  }
  renderActive(k);
}
if (stage) stage.onActive = (k) => renderActive(k % N);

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
const cardColor = CATALOG.map(() => 0);
$$('.card[data-series]').forEach((card) => {
  const i = Number(card.dataset.index);
  const g = CATALOG[i];
  const img = card.querySelector('.card__media img');
  const wa = card.querySelector('.card__cta');
  const btns = [...card.querySelectorAll('.swatch-btn')];
  btns.forEach((b, k) =>
    b.addEventListener('click', () => {
      const v = g.items[k];
      cardColor[i] = k;
      btns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === k)));
      img.srcset = `${v.img480} 400w, ${v.img} 800w`;
      img.src = v.img480;
      img.alt = `${g.name} warna ${v.label} pada manekin`;
      card.querySelector('[data-card-warna]').textContent = v.label;
      wa.href = waLink(seriesMessage(g, v.label));
    }),
  );
  card.querySelector('.card__stage')?.addEventListener('click', () => {
    go(i, 'card');
    pickColor(cardColor[i], false);
    scrollToTarget('#atelier');
  });
});

// ------------------------------------------------------------------ gulungan kain
const kEls = {
  root: $('[data-kain]'),
  canvas: $('[data-kain-canvas]'),
  img: $('[data-kain-img]'),
  index: $('[data-kain-index]'),
  name: $('[data-kain-name]'),
  warna: $('[data-kain-warna]'),
  colors: $('[data-kain-colors]'),
  live: $('[data-kain-live]'),
};
const kColor = SERIES.map(() => 0);
let kActive = 0;
kain = new Kain({ canvas: kEls.canvas, container: kEls.root, series: SERIES });
if (kain.init()) {
  kain.motion = motionOn;
  // Baru dimuat dan digambar ketika bagian ini mendekati layar.
  new IntersectionObserver(([en]) => (en.isIntersecting ? kain.start() : kain.stop()), { rootMargin: '10% 0px' }).observe(kEls.root);
  kain.onActive = (i) => renderKain(i);
} else {
  kain = null;
  kEls.canvas.hidden = true;
  kEls.img.hidden = false;
}
function renderKain(i, announce = true) {
  kActive = i;
  const g = SERIES[i];
  const v = g.items[kColor[i]];
  kEls.index.textContent = `${g.index} / ${String(N).padStart(2, '0')}`;
  kEls.name.textContent = g.name;
  kEls.warna.textContent = v.label;
  colorButtons(kEls.colors, g.items, kColor[i], (k) => {
    kColor[i] = k;
    kain?.setColor(i, g.items[k].kain);
    renderKain(i);
    kEls.colors.children[k]?.focus({ preventScroll: true });
    centerIn(kEls.colors, kEls.colors.children[k]);
  });
  if (!kain) {
    kEls.img.src = v.kain;
    kEls.img.alt = `Motif kain ${g.name} warna ${v.label}`;
  }
  if (announce) kEls.live.textContent = `Kain ${g.name}, warna ${v.label}.`;
}
function goKain(i) {
  const k = ((i % N) + N) % N;
  if (kain) kain.go(k);
  else renderKain(k);
}
renderKain(0, false);
$('[data-kain-prev]').addEventListener('click', () => goKain(kActive - 1));
$('[data-kain-next]').addEventListener('click', () => goKain(kActive + 1));

// Motif yang dipilih langsung tercatat di formulir pesanan.
$('[data-kain-pesan]').addEventListener('click', () => {
  const g = SERIES[kActive];
  const form = $('[data-mitra-form]');
  form.querySelector(`[data-seri="${g.id}"]`).checked = true;
  const note = form.elements.catatan;
  const baris = `${g.name}: ${g.items[kColor[kActive]].label}`;
  const isi = note.value.split('\n').filter((l) => l.trim() && l.trim() !== baris);
  note.value = [...isi, baris].join('\n');
  scrollToTarget('#mitra');
});

// Tombol WA melayang: muncul setelah hero, sembunyi sejak bagian kain karena di sana sudah ada tombol pesan.
const waFloat = els.waFloat;
ScrollTrigger.create({
  trigger: '#atelier',
  start: 'top+=40% top',
  endTrigger: '#kain',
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
