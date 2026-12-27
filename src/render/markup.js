// Render HTML statis saat build (dipanggil dari vite.config.js -> transformIndexHtml).
// Hasilnya ikut di index.html: bisa dibaca mesin pencari & tetap tampil tanpa JavaScript.
import { SERIES, CATALOG, SITE, PACK_NOTE, waLink, seriesMessage, GENERAL_MESSAGE } from '../data/series.js';
import { STEPS, FAQ } from '../data/content.js';

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function heroChips() {
  return SERIES.map(
    (g, i) => `<button class="chip" type="button" data-index="${i}" aria-pressed="${i === 0}">${esc(g.name)}</button>`,
  ).join('');
}

export function seriesNav() {
  return CATALOG.map(
    (s) =>
      `<a class="snav__link" href="#seri-${s.id}"><span>${s.index}</span>${esc(s.name.replace(' Series', ''))}</a>`,
  ).join('');
}

const altWarna = (s, v) => `${s.name} warna ${v.label}${s.foto ? '' : ' pada manekin'}`;

// Warna yang punya gambar menjadi tombol; sisanya cukup ditulis.
function swatches(s) {
  const pick = s.items.filter((v) => v.img480).length > 1;
  return (
    `<div class="swatches"${pick ? ` role="group" aria-label="Pilih warna ${esc(s.name)}"` : ''}>` +
    s.items
      .map((v, k) => {
        const dot = `<span class="swatch" style="--sw:${v.hex}" aria-hidden="true"></span>`;
        return pick
          ? `<button class="swatch-btn" type="button" data-k="${k}" aria-pressed="${k === 0}" aria-label="${esc(v.label)}" title="${esc(v.label)}">${dot}</button>`
          : `<span class="swatch-txt">${dot}${esc(v.label)}</span>`;
      })
      .join('') +
    '</div>'
  );
}

export function seriesCards() {
  const cards = CATALOG.map((s, i) => {
    const v = s.items[0];
    const pick = s.items.filter((x) => x.img480).length > 1;
    return `
      <article class="card reveal${s.foto ? ' card--foto' : ''}" id="seri-${s.id}" data-series="${s.id}" data-index="${i}">
        <figure class="card__media">
          <img src="${v.img480}" srcset="${v.img480} ${s.foto ? '480w' : '400w'}, ${v.img} ${s.foto ? '720w' : '800w'}"
            sizes="(min-width: 1100px) 20vw, (min-width: 720px) 30vw, 44vw"
            width="400" height="620" loading="lazy" decoding="async" crossorigin="anonymous" alt="${esc(altWarna(s, v))}">
          <span class="card__index">${s.index}</span>
          ${s.foto ? '' : `<button class="card__stage" type="button" data-index="${i}" aria-label="Lihat ${esc(s.name)} di panggung 3D">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14.3-4.9M20 12a8 8 0 0 1-14.3 4.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M18.6 3.6v3.8h-3.8M5.4 20.4v-3.8h3.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>`}
        </figure>
        <div class="card__body">
          <h3 class="card__name">${esc(s.name)}</h3>
          <p class="card__line">${esc(s.silhouette)}</p>
          <div class="card__colors">
            ${swatches(s)}
            ${pick ? `<p class="card__warna" data-card-warna>${esc(v.label)}</p>` : ''}
          </div>
          <a class="btn btn--dark btn--block card__cta" href="${esc(waLink(seriesMessage(s)))}" target="_blank" rel="noopener"
            data-wa="${s.id}">Tanya Harga Grosir<span class="sr-only"> ${esc(s.name)} via WhatsApp</span></a>
        </div>
      </article>`;
  }).join('');
  const more = `
      <article class="card card--more reveal">
        <img class="card__mark" src="/assets/brand/canio-mark-gold.webp" width="96" height="96" alt="" loading="lazy">
        <h3 class="card__name">Butuh seri lain atau warna terbaru?</h3>
        <p class="card__line">Hubungi admin untuk pilihan warna dan stok hari ini.</p>
        <a class="btn btn--gold btn--block" href="${esc(waLink(GENERAL_MESSAGE))}" target="_blank" rel="noopener">Minta Katalog</a>
      </article>`;
  return cards + more;
}

export function steps() {
  return STEPS.map(
    (s, i) => `
      <li class="step reveal">
        <span class="step__n">${String(i + 1).padStart(2, '0')}</span>
        <div><h3 class="step__t">${esc(s.title)}</h3><p>${esc(s.text)}</p></div>
      </li>`,
  ).join('');
}

export function faq() {
  return FAQ.map(
    (f, i) => `
      <details class="faq__item reveal"${i === 0 ? ' open' : ''}>
        <summary><span>${esc(f.q)}</span><i aria-hidden="true"></i></summary>
        <p>${esc(f.a)}</p>
      </details>`,
  ).join('');
}

export function mitraChecks() {
  return CATALOG.map(
    (s) =>
      `<label class="pick"><input type="checkbox" name="seri" data-seri="${s.id}" value="${esc(s.name)}"><span>${esc(s.name.replace(' Series', ''))}</span></label>`,
  ).join('');
}

export function jsonLd() {
  const abs = (p) => `${SITE.url}${p}`;
  const store = {
    '@type': ['ClothingStore', 'WholesaleStore'],
    '@id': `${SITE.url}/#store`,
    name: SITE.name,
    alternateName: 'Canio',
    description:
      'Koleksi grosir Canio Boutique dari Sukabumi. Gamis Tanaya, Adelia, Naura Heritage, Celestia, dan Marbella, atasan Aurelia dan Kirana, serta palet Signature. Hubungi admin via WhatsApp untuk harga dan stok.',
    url: `${SITE.url}/`,
    logo: abs('/assets/brand/canio-logo-gold.webp'),
    image: [abs('/og-image.jpg?v=tanaya'), ...CATALOG.map((s) => abs(s.items[0].img))],
    telephone: `+${SITE.waNumber}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: SITE.city,
      addressRegion: SITE.region,
      addressCountry: 'ID',
    },
    areaServed: { '@type': 'Country', name: 'Indonesia' },
    sameAs: [`https://www.instagram.com/${SITE.instagram}/`],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: `+${SITE.waNumber}`,
      url: `https://wa.me/${SITE.waNumber}`,
      availableLanguage: ['id'],
      areaServed: 'ID',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Katalog Grosir Canio',
      itemListElement: CATALOG.map((s, i) => ({
        '@type': 'Offer',
        position: i + 1,
        businessFunction: 'http://purl.org/goodrelations/v1#Sell',
        eligibleCustomerType: 'http://purl.org/goodrelations/v1#Business',
        url: `${SITE.url}/#seri-${s.id}`,
        itemOffered: {
          '@type': 'Product',
          name: s.name,
          description: `${s.silhouette} ${s.fabric}`,
          image: s.items.filter((v) => v.img).map((v) => abs(v.img)),
          color: s.items.map((v) => v.label).join(', '),
          category: 'Busana muslimah',
          brand: { '@type': 'Brand', name: 'Canio' },
        },
      })),
    },
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE.url}/#website`,
    url: `${SITE.url}/`,
    name: 'Canio Boutique — Lookbook Grosir',
    inLanguage: 'id-ID',
    publisher: { '@id': `${SITE.url}/#store` },
  };
  const page = {
    '@type': 'WebPage',
    '@id': `${SITE.url}/#webpage`,
    url: `${SITE.url}/`,
    name: 'Koleksi Grosir Canio — Gamis dan Atasan Muslimah',
    isPartOf: { '@id': `${SITE.url}/#website` },
    about: { '@id': `${SITE.url}/#store` },
    primaryImageOfPage: abs('/og-image.jpg?v=tanaya'),
    inLanguage: 'id-ID',
  };
  const faqPage = {
    '@type': 'FAQPage',
    '@id': `${SITE.url}/#faq`,
    mainEntity: FAQ.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': [store, website, page, faqPage] }, null, 2);
  return `<script type="application/ld+json">\n${json.replace(/</g, '\\u003c')}\n</script>`;
}

export const PACK = esc(PACK_NOTE);
