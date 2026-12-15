// Sumber data tunggal untuk panggung 3D, grid katalog, form mitra, dan JSON-LD.
// Modul ini murni data (tanpa API browser) agar bisa dipakai juga saat build (vite.config.js).
//
// CATATAN KONTEN: foto tiap seri adalah crop dari foto katalog resmi Canio
// (Midnight Lace, Didi Maxi Set, Ailza Set, Celestia). Pemetaan nama seri <-> foto
// adalah usulan tata letak dan perlu dikonfirmasi Canio. Deskripsi kain ditulis dari
// apa yang terlihat di foto; komposisi kain, isi seri, dan harga dikonfirmasi admin.

export const SITE = {
  url: 'https://canio.biz.id',
  name: 'Canio Boutique',
  city: 'Sukabumi',
  region: 'Jawa Barat',
  instagram: 'canioboutique',
  waNumber: '6281977722033',
  waDisplay: '+62 819-7772-2033',
};

export const PACK_NOTE =
  'Satu model dalam beberapa warna atau ukuran. Jumlah isi per seri tercantum di price list dari admin.';

export const SERIES = [
  {
    id: 'almira',
    name: 'Almira Series',
    silhouette: "Set khimar syar'i dengan rok lebar yang jatuh menyapu lantai.",
    fabric: 'Hitam pekat dengan renda bermotif di sepanjang tepi bawah rok.',
    modest: 'Khimar panjang menutup dada hingga lengan; potongan longgar, tidak membentuk badan.',
    colors: [{ name: 'Midnight Black', hex: '#1E1C1E' }],
    source: 'Canio_Catalog_Midnight_Lace_Official.jpg',
    // Titik callout pada panel (u kiri->kanan, v bawah->atas)
    anchors: { fabric: [0.42, 0.21], modest: [0.52, 0.58], pack: [0.8, 0.34] },
  },
  {
    id: 'kirana',
    name: 'Kirana Series',
    silhouette: 'Gamis A-line dengan outer panjang dan kerah berdiri.',
    fabric: 'Permukaan satin berkilau dengan motif tercetak; outer tipis menjuntai di kedua sisi.',
    modest: 'Kerah berdiri tertutup, lengan panjang bermanset, panjang hingga mata kaki.',
    colors: [{ name: 'Dusty Blue', hex: '#6F8798' }],
    source: 'Canio_Catalog_Didi_Maxi_Set.jpg',
    anchors: { fabric: [0.62, 0.18], modest: [0.5, 0.7], pack: [0.24, 0.42] },
  },
  {
    id: 'amara',
    name: 'Amara Series',
    silhouette: 'Gamis dengan rok bertingkat dan panel tengah polos.',
    fabric: 'Motif garis multiwarna di atas dasar hijau zaitun.',
    modest: 'Lengan panjang dengan karet di pergelangan; rok menutup hingga mata kaki.',
    colors: [
      { name: 'Olive', hex: '#6B6F47' },
      { name: 'Brick', hex: '#A2553A' },
      { name: 'Cream', hex: '#E7DECB' },
    ],
    source: 'Canio_Catalog_Ailza_Set_Official.jpg',
    anchors: { fabric: [0.6, 0.2], modest: [0.4, 0.62], pack: [0.74, 0.44] },
  },
  {
    id: 'rosalyn',
    name: 'Rosalyn Series',
    silhouette: 'Gamis A-line dengan outer transparan yang mengembang saat bergerak.',
    fabric: 'Satin lembut warna mauve dengan motif tercetak senada.',
    modest: 'Kerah berdiri, lengan panjang bervolume, panjang hingga mata kaki.',
    colors: [{ name: 'Mauve', hex: '#B596A4' }],
    source: 'Canio_Catalog_Didi_Maxi_Set.jpg',
    anchors: { fabric: [0.72, 0.3], modest: [0.46, 0.74], pack: [0.36, 0.22] },
  },
  {
    id: 'naura-heritage',
    name: 'Naura Heritage',
    silhouette: 'Gamis A-line dengan panel tengah bertekstur dan lengan balon.',
    fabric: 'Dasar hitam dengan motif floral merah muda dan emas di sepanjang badan.',
    modest: 'Kerah tinggi tertutup dan manset berkaret di pergelangan.',
    colors: [
      { name: 'Midnight Black', hex: '#201E1D' },
      { name: 'Rose Gold', hex: '#C49A86' },
    ],
    source: 'Canio_Banner_Celestia_5Colours_Shopee.jpg',
    anchors: { fabric: [0.36, 0.3], modest: [0.47, 0.76], pack: [0.5, 0.1] },
  },
  {
    id: 'tanaya',
    name: 'Tanaya Series',
    silhouette: 'Gamis panjang dengan outer berpotongan lurus dan aksen lipit di lengan.',
    fabric: 'Satin abu arang dengan motif paisley tercetak.',
    modest: 'Kerah berdiri, kancing depan tertutup, panjang hingga mata kaki.',
    colors: [{ name: 'Charcoal', hex: '#5A5C62' }],
    source: 'Canio_Catalog_Didi_Maxi_Set.jpg',
    anchors: { fabric: [0.6, 0.26], modest: [0.5, 0.74], pack: [0.3, 0.4] },
  },
  {
    id: 'adelia',
    name: 'Adelia Series',
    silhouette: 'Gamis A-line dengan panel dada berlipit dan lengan balon.',
    fabric: 'Krem lembut dengan motif floral abu kehijauan di sepanjang badan.',
    modest: 'Kerah tinggi, lengan panjang bermanset, potongan longgar dari bahu.',
    colors: [{ name: 'Soft Cream', hex: '#E6D9C0' }],
    source: 'Canio_Banner_Celestia_5Colours_Shopee.jpg',
    anchors: { fabric: [0.4, 0.24], modest: [0.5, 0.74], pack: [0.72, 0.4] },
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
  'Halo Admin Canio, saya ingin meminta katalog dan price list grosir terbaru',
  '(dari lookbook canio.biz.id). Terima kasih.',
].join('\n');
