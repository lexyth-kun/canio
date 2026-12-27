// Sumber data tunggal untuk panggung 3D, grid katalog, form mitra, dan JSON-LD.
// Modul ini murni data (tanpa API browser) agar bisa dipakai juga saat build (vite.config.js).

export const SITE = {
  url: 'https://canio.biz.id',
  name: 'Canio Boutique',
  city: 'Sukabumi',
  region: 'Jawa Barat',
  instagram: 'canioboutique',
  waNumber: '628112110144',
  waDisplay: 'Hubungi Admin',
};

export const PACK_NOTE =
  'Pilihan warna, ukuran, dan jumlah per paket tersedia di daftar harga grosir.';
const MIN_3 = 'Pesanan grosir minimal 3 pcs / 3 warna. Ukuran dan harga ada di daftar harga admin.';

// Titik penunjuk (u, v) pada gambar manekin, menurut bentuk busana.
const ANCHORS = {
  gamis: { fabric: [0.44, 0.42], modest: [0.66, 0.55], pack: [0.58, 0.16] },
  atasan: { fabric: [0.42, 0.6], modest: [0.7, 0.32], pack: [0.57, 0.24] },
};

// Gambar yang pernah diganti memakai nomor versi, karena /assets disimpan browser 30 hari.
const GANTI = new Set(['kirana-dusty-blue', 'naraya', 'canio-lumiere', 'organza-plum', 'organza-cokelat', 'organza-hitam']);
const versi = (id) => (GANTI.has(id) ? '?v=2' : '');

// Satu entri = satu seri. Tiap warna punya gambar manekin dan tekstur kain dengan id yang sama
// di /assets/maneken dan /assets/kain. Nama warna mengikuti poster Canio; `deskriptif: true`
// berarti posternya tidak menulis nama warna, jadi yang tampil hanya sebutan warna umum.
export const SERIES = [
  {
    id: 'tanaya', name: 'Tanaya Series', kind: 'gamis', pack: MIN_3,
    silhouette: 'Gamis berkerah tegak dengan rok lebar dan panel tengah sampai kelim.',
    fabric: 'Bunga dan sulur mengapit panel wajik bermonogram Canio.',
    modest: 'Lengan panjang berkerut di atas manset bermotif bunga.',
    items: [
      { id: 'tanaya-sage', label: 'Ivory Sage', hex: '#AAA085' },
      { id: 'tanaya-midnight', label: 'Midnight Olive', hex: '#48392A' },
      { id: 'tanaya-blush-rose', label: 'Blush Rose', hex: '#D8A599' },
      { id: 'tanaya-mocha', label: 'Mocha Luxe', hex: '#AD8B70' },
    ],
  },
  {
    id: 'adelia', name: 'Adelia Series', kind: 'gamis', pack: MIN_3,
    silhouette: 'Gamis potongan A dengan lengan balon dan kerah tinggi.',
    fabric: 'Rangkaian bunga naik dari kelim, mengapit panel tengah yang lebih gelap.',
    modest: 'Lengan balon dengan manset berkancing mutiara.',
    items: [
      { id: 'adelia-midnight-teal', label: 'Midnight Teal', hex: '#2F3432' },
      { id: 'adelia-misty-grace', label: 'Misty Grace', hex: '#A8979A' },
      { id: 'adelia-sandy-olive', label: 'Sandy Olive', hex: '#A89B5C' },
    ],
  },
  {
    id: 'naura', name: 'Naura Series', kind: 'gamis', pack: MIN_3,
    silhouette: 'Naura Heritage: gamis panjang dengan ornamen simetris dan motif di tepi rok.',
    fabric: 'Dua jalur bunga kecil mengikuti medali di garis tengah.',
    modest: 'Garis leher berhias dan lengan panjang bermanset motif.',
    items: [
      { id: 'naura-sage', label: 'Sage Green', hex: '#A9B8A4' },
      { id: 'naura-beige', label: 'Soft Beige', hex: '#D3B08E' },
      { id: 'naura-taupe', label: 'Taupe', hex: '#8E7B72' },
      { id: 'naura-emas', label: 'Gold', hex: '#A98545' },
      { id: 'naura-merah-muda', label: 'Pink', hex: '#DFA0A4' },
    ],
  },
  {
    id: 'celestia', name: 'Celestia Series', kind: 'gamis',
    silhouette: 'Gamis lurus melebar dengan panel anyam di bagian dada.',
    fabric: 'Sulur bunga bersambung dari dada sampai kelim.',
    modest: 'Kerah tinggi dan lengan panjang bermanset.',
    items: [
      { id: 'celestia-dusty-blue', label: 'Dusty Blue', hex: '#6C7F92' },
      { id: 'celestia-blush-pink', label: 'Blush Pink', hex: '#E0BDB9' },
      { id: 'celestia-soft-cream', label: 'Soft Cream', hex: '#E6D7BD' },
      { id: 'celestia-midnight-black', label: 'Midnight Black', hex: '#2B2927' },
      { id: 'celestia-ivory-white', label: 'Ivory White', hex: '#EDE6DC' },
    ],
  },
  {
    id: 'aurelia', name: 'Aurelia Series', kind: 'atasan', deskriptif: true,
    silhouette: 'Atasan berlapis dengan kelim panjang di bagian dalam.',
    fabric: 'Motif bunga halus di lapisan luar, garis vertikal di lapisan dalam.',
    modest: 'Kerah bulat dan lengan panjang bergaris dengan manset lurus.',
    items: [
      { id: 'aurelia-hitam', label: 'Hitam', hex: '#4A4644' },
      { id: 'aurelia-biru', label: 'Biru abu', hex: '#727988' },
      { id: 'aurelia-merah-muda', label: 'Merah muda', hex: '#D2BBB5' },
      { id: 'aurelia-gading', label: 'Gading', hex: '#D0C8B4' },
      { id: 'aurelia-cokelat', label: 'Cokelat', hex: '#84705F' },
    ],
  },
  {
    id: 'kirana', name: 'Kirana Series', kind: 'atasan',
    silhouette: 'Atasan berkancing dari Marbella import dengan kerah kemeja.',
    fabric: 'Motif paisley dibingkai garis tegas di dada dan lengan.',
    modest: 'Lengan panjang dengan manset berkancing.',
    items: [
      { id: 'kirana-warm-brown', label: 'Warm Brown', hex: '#9A5F43' },
      { id: 'kirana-deep-olive', label: 'Deep Olive', hex: '#4C4C36' },
      { id: 'kirana-dusty-blue', label: 'Dusty Blue', hex: '#7D8296' },
    ],
  },
  {
    id: 'marbella', name: 'Marbella Series', kind: 'gamis',
    silhouette: 'Gamis longgar bermotif penuh dari kerah sampai kelim.',
    fabric: 'Bunga putih di atas dasar hijau dan cokelat dengan pita garis di rok.',
    modest: 'Kerah bulat tinggi dan lengan berkerut di pergelangan.',
    items: [{ id: 'marbella-persian-green', label: 'Persian Green', hex: '#40595A' }],
  },
  {
    id: 'naraya', name: 'Naraya Series', kind: 'gamis', deskriptif: true,
    silhouette: 'Gamis motif medali dengan outer tipis berenda di sepanjang bukaan.',
    fabric: 'Medali bunga simetris di atas dasar gading.',
    modest: 'Lengan lebar dengan manset bermotif gelap.',
    items: [{ id: 'naraya', label: 'Gading', hex: '#DCCDB4' }],
  },
  {
    id: 'lumiere', name: 'Lumière Series', kind: 'gamis', deskriptif: true,
    silhouette: 'Busana satin dua warna dengan lapisan pendek di bahu dan dada.',
    fabric: 'Satin mengilap berpanel abu gelap dengan sulaman bunga di tepinya.',
    modest: 'Kerah tinggi dan lengan berlapis dua.',
    items: [{ id: 'canio-lumiere', label: 'Abu mauve', hex: '#75686B' }],
  },
  {
    id: 'organza', name: 'Marbella Organza', kind: 'gamis', deskriptif: true,
    silhouette: 'Bagian dalam Marbella dengan outer organza bermotif.',
    fabric: 'Organza tembus pandang di atas motif bunga dan renda.',
    modest: 'Lengan longgar bermotif renda.',
    items: [
      { id: 'organza-plum', label: 'Plum', hex: '#76565F' },
      { id: 'organza-cokelat', label: 'Cokelat gelap', hex: '#4A3D39' },
      { id: 'organza-hitam', label: 'Hitam', hex: '#2C2A2D' },
    ],
  },
].map((s, i) => ({
  pack: PACK_NOTE,
  ...s,
  index: String(i + 1).padStart(2, '0'),
  items: s.items.map((v) => ({
    ...v,
    anchors: ANCHORS[v.kind || s.kind],
    img: `/assets/maneken/${v.id}.webp${versi(v.id)}`,
    img480: `/assets/maneken/${v.id}-400.webp${versi(v.id)}`,
    kain: `/assets/kain/${v.id}.webp`,
  })),
}));

// Signature difoto dalam keadaan terlipat, jadi hanya tampil di katalog.
export const SIGNATURE = {
  id: 'signature', name: 'Palet Signature', index: String(SERIES.length + 1).padStart(2, '0'), pack: PACK_NOTE, foto: true,
  silhouette: 'Busana lipat beraksen monogram Canio dalam tiga warna gelap.',
  fabric: 'Bunga kecil menghiasi sisi panel bermotif lengkung.',
  items: [
    { id: 'signature-plum', label: 'Plum Maroon', hex: '#51353B', img: '/assets/series/signature-plum.webp', img480: '/assets/series/signature-plum-480.webp' },
    { id: 'signature-navy', label: 'Deep Navy', hex: '#202C44' },
    { id: 'signature-black', label: 'Charcoal Black', hex: '#2C2A2B' },
  ],
};
export const CATALOG = [...SERIES, SIGNATURE];

export function waLink(text) {
  return `https://wa.me/${SITE.waNumber}?text=${encodeURIComponent(text)}`;
}

export function seriesMessage(s, warna = '') {
  return [
    'Halo Admin Canio, saya pemilik toko/distributor dan ingin menanyakan harga grosir',
    `untuk *${s.name}*${warna ? ` warna *${warna}*` : ''} (dari lookbook canio.biz.id).`,
    '',
    'Mohon info isi paket per seri, pilihan warna, dan stok terbaru. Terima kasih.',
  ].join('\n');
}

export const GENERAL_MESSAGE = [
  'Halo Admin Canio, saya ingin meminta katalog dan daftar harga grosir terbaru',
  '(dari lookbook canio.biz.id). Terima kasih.',
].join('\n');
