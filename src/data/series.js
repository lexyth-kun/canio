// Sumber data tunggal untuk panggung 3D, grid katalog, form mitra, dan JSON-LD.
// Modul ini murni data (tanpa API browser) agar bisa dipakai juga saat build (vite.config.js).

export const SITE = {
  url: 'https://canio.biz.id',
  name: 'Canio Boutique',
  city: 'Sukabumi',
  region: 'Jawa Barat',
  instagram: 'canioboutique',
  waNumber: '27748304118',
  waDisplay: 'Hubungi Admin',
};

export const PACK_NOTE =
  'Pilihan warna, ukuran, dan jumlah per paket tersedia di daftar harga grosir.';

export const SERIES = [
  {
    id: 'tanaya-sage', name: 'Tanaya Ivory Sage', label: 'Ivory Sage',
    silhouette: 'Gamis berkerah tegak dengan rok lebar dan panel hijau lembut.',
    fabric: 'Sulur dan bunga merah muda di atas dasar hijau sage dan gading.',
    modest: 'Lengan panjang dengan manset bermotif senada.',
    colors: [{ name: 'Ivory Sage', hex: '#AAA085' }],
    anchors: { fabric: [0.43, 0.27], modest: [0.72, 0.53], pack: [0.56, 0.14] },
  },
  {
    id: 'tanaya-midnight', name: 'Tanaya Midnight Olive', label: 'Midnight Olive',
    silhouette: 'Detail gamis gelap dengan kerah tegak dan lengan bervolume.',
    fabric: 'Bunga merah muda dan sulur pucat membingkai panel tengah.',
    modest: 'Manset hitam beraksen bunga kecil.',
    colors: [{ name: 'Midnight Olive', hex: '#48392A' }],
    anchors: { fabric: [0.29, 0.54], modest: [0.83, 0.3], pack: [0.52, 0.14] },
  },
  {
    id: 'aurelia', name: 'Aurelia Series', label: 'Aurelia',
    silhouette: 'Atasan berlapis dengan kelim panjang di bagian dalam.',
    fabric: 'Motif bunga halus berpadu dengan garis vertikal.',
    modest: 'Kerah bulat dan lengan panjang dengan manset lurus.',
    colors: [{name:'Biru abu',hex:'#727988'}, {name:'Merah muda',hex:'#DABFBA'}, {name:'Krem',hex:'#DBCEB8'}],
    anchors: { fabric: [0.54, 0.48], modest: [0.23, 0.23], pack: [0.65, 0.16] },
  },
  {
    id: 'tanaya-rose', name: 'Tanaya Blush Rose', label: 'Blush Rose',
    silhouette: 'Gamis merah muda dengan rok melebar dan aksen mawar.',
    fabric: 'Dua jalur bunga memanjang hingga kelim.',
    modest: 'Kerah tegak dan lengan berkerut di atas manset.',
    colors: [{ name: 'Blush Rose', hex: '#D8A599' }],
    anchors: { fabric: [0.4, 0.3], modest: [0.73, 0.57], pack: [0.52, 0.18] },
  },
  {
    id: 'naura', name: 'Naura Heritage', label: 'Naura',
    silhouette: 'Gamis panjang dengan ornamen simetris dan motif di tepi rok.',
    fabric: 'Rangkaian bunga kecil mengikuti garis tengah gamis.',
    modest: 'Kerah tinggi berpola dan lengan panjang.',
    colors: [{name:'Sage',hex:'#9E9B87'}, {name:'Beige',hex:'#CBA482'}, {name:'Emas',hex:'#B48147'}],
    anchors: { fabric: [0.45, 0.23], modest: [0.52, 0.82], pack: [0.77, 0.37] },
  },
  {
    id: 'tanaya-mocha', name: 'Tanaya Mocha Luxe', label: 'Mocha Luxe',
    silhouette: 'Detail gamis cokelat muda dengan garis biru keabu-abuan.',
    fabric: 'Sulur biru dan bunga krem mengapit motif geometris.',
    modest: 'Manset lebar dengan kancing kecil di sisi luar.',
    colors: [{ name: 'Mocha Luxe', hex: '#AD8B70' }],
    anchors: { fabric: [0.33, 0.55], modest: [0.83, 0.22], pack: [0.46, 0.19] },
  },
  {
    id: 'signature-plum', name: 'Signature Plum Maroon', label: 'Signature',
    silhouette: 'Busana lipat warna plum beraksen monogram Canio.',
    fabric: 'Bunga kecil menghiasi sisi panel bermotif lengkung.',
    modest: 'Tepi bergaris tipis dan aksen bulat berwarna emas.',
    colors: [{ name: 'Plum Maroon', hex: '#51353B' }],
    anchors: { fabric: [0.42, 0.32], modest: [0.74, 0.54], pack: [0.56, 0.2] },
  },
].map((s, i) => ({
  ...s,
  index: String(i + 1).padStart(2, '0'),
  img: `/assets/series/${s.id}.webp`,
  img480: `/assets/series/${s.id}-480.webp`,
}));

export function waLink(text) {
  return `https://wa.me/${SITE.waNumber}?text=${encodeURIComponent(text)}`;
}

export function seriesMessage(s) {
  return [
    'Halo Admin Canio, saya pemilik toko/distributor dan ingin menanyakan harga grosir',
    `untuk *${s.name}* (dari lookbook canio.biz.id).`,
    '',
    'Mohon info isi paket per seri, pilihan warna, dan stok terbaru. Terima kasih.',
  ].join('\n');
}

export const GENERAL_MESSAGE = [
  'Halo Admin Canio, saya ingin meminta katalog dan daftar harga grosir terbaru',
  '(dari lookbook canio.biz.id). Terima kasih.',
].join('\n');
