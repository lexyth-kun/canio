// Pipeline aset Canio: crop foto katalog resmi -> WebP, logo emas -> WebP transparan.
// Jalankan sekali: `npm run assets` (butuh folder sumber Laporan PKL di mesin lokal).
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = '/Users/lexyth/Desktop/Laporan PKL/Aset Logo Kunproduction & Foto Brand_Adrian Ali Muthi';
const CLIENT = path.join(ROOT, '04_Aset_Resmi_Klien/Canio_Boutique');
const CURATED = path.join(ROOT, '05_Foto_Kurasi_Sumber_Terpercaya');
const OUT = path.resolve('public/assets');

const src = {
  logo: path.join(CLIENT, 'Canio_Logo_CN_Gold_Official.png'),
  lace: path.join(CLIENT, 'Canio_Catalog_Midnight_Lace_Official.jpg'),
  didi: path.join(CLIENT, 'Canio_Catalog_Didi_Maxi_Set.jpg'),
  ailza: path.join(CLIENT, 'Canio_Catalog_Ailza_Set_Official.jpg'),
  celestia: path.join(CLIENT, 'Canio_Banner_Celestia_5Colours_Shopee.jpg'),
  interior: path.join(CURATED, 'Pexels_Minimalist_Boutique_Interior.jpg'),
  rack: path.join(CURATED, 'Pexels_Boutique_Garment_Rack_Clean.jpg'),
  editorial: path.join(CURATED, 'Pexels_Minimal_Editorial_Apparel_Rack.jpg'),
};

// Crop 2:3 tiap seri dari foto katalog resmi Canio (left, top, width, height dalam piksel sumber).
// PENTING: pemetaan nama seri <-> foto adalah usulan tata letak; konfirmasi ke Canio sebelum tayang.
const SERIES = [
  { slug: 'almira', file: src.lace, box: [205, 180, 630, 945] },
  { slug: 'kirana', file: src.didi, box: [342, 130, 340, 510] },
  { slug: 'amara', file: src.ailza, box: [140, 95, 367, 550] },
  { slug: 'rosalyn', file: src.didi, box: [684, 514, 340, 510] },
  { slug: 'naura-heritage', file: src.celestia, box: [476, 150, 293, 440] },
  { slug: 'tanaya', file: src.didi, box: [684, 0, 340, 510] },
  { slug: 'adelia', file: src.celestia, box: [323, 150, 293, 440] },
];

async function series() {
  await mkdir(path.join(OUT, 'series'), { recursive: true });
  for (const s of SERIES) {
    const [left, top, width, height] = s.box;
    const base = sharp(s.file).extract({ left, top, width, height });
    for (const [w, h, suffix, q] of [[720, 1080, '', 82], [480, 720, '-480', 80]]) {
      await base
        .clone()
        .resize(w, h, { kernel: 'lanczos3', fit: 'cover' })
        .sharpen({ sigma: 0.7, m1: 0.6, m2: 1.4 })
        .webp({ quality: q, effort: 6, smartSubsample: true })
        .toFile(path.join(OUT, 'series', `${s.slug}${suffix}.webp`));
    }
    console.log('series', s.slug);
  }
}

// Logo resmi = emas di atas hitam pekat (tanpa alpha). Alpha matte dari kanal maksimum,
// warna di-unpremultiply terhadap latar hitam supaya tepi anti-alias tetap emas.
async function logo() {
  await mkdir(path.join(OUT, 'brand'), { recursive: true });
  const { data, info } = await sharp(src.logo).raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;
  const rgba = Buffer.alloc(W * H * 4);
  const rowHas = new Uint8Array(H);
  for (let i = 0; i < W * H; i++) {
    const r = data[i * C], g = data[i * C + 1], b = data[i * C + 2];
    const m = Math.max(r, g, b);
    let a = (m - 6) / (168 - 6);
    a = a < 0 ? 0 : a > 1 ? 1 : a;
    const k = a > 0.001 ? 1 / a : 0;
    rgba[i * 4] = Math.min(255, Math.round(r * k));
    rgba[i * 4 + 1] = Math.min(255, Math.round(g * k));
    rgba[i * 4 + 2] = Math.min(255, Math.round(b * k));
    rgba[i * 4 + 3] = Math.round(a * 255);
    if (a > 0.2) rowHas[(i / W) | 0] = 1;
  }
  // Cari celah horizontal antara monogram CN dan wordmark CANIO.
  const rows = [];
  let inRun = false, start = 0;
  for (let y = 0; y < H; y++) {
    if (rowHas[y] && !inRun) { inRun = true; start = y; }
    if (!rowHas[y] && inRun) { inRun = false; rows.push([start, y - 1]); }
  }
  console.log('logo row runs', rows);
  const img = sharp(rgba, { raw: { width: W, height: H, channels: 4 } });
  const full = await img.clone().png().toBuffer().then((b) => sharp(b).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true }));
  await sharp(full.data).resize(1000).webp({ quality: 90, alphaQuality: 95, effort: 6 })
    .toFile(path.join(OUT, 'brand', 'canio-logo-gold.webp'));
  // Monogram CN saja = run pertama (paling tinggi).
  const [m0, m1] = rows.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
  const mark = await sharp(await img.clone().png().toBuffer()).extract({ left: 0, top: m0, width: W, height: m1 - m0 + 1 })
    .png().toBuffer();
  const markTrim = await sharp(mark).trim({ threshold: 1 }).png().toBuffer();
  await sharp(markTrim).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ quality: 90, alphaQuality: 95, effort: 6 }).toFile(path.join(OUT, 'brand', 'canio-mark-gold.webp'));
  // Apple touch icon: monogram emas di atas espresso (#3F342D).
  const markSmall = await sharp(markTrim).resize(124, 124, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: 180, height: 180, channels: 4, background: '#3F342D' } })
    .composite([{ input: markSmall, gravity: 'center' }]).png()
    .toFile(path.resolve('public/apple-touch-icon.png'));
  console.log('logo done');
}

async function atelier() {
  await mkdir(path.join(OUT, 'atelier'), { recursive: true });
  for (const [key, name] of [['interior', 'boutique-interior'], ['rack', 'garment-rack'], ['editorial', 'editorial-rack']]) {
    for (const [w, suffix] of [[960, ''], [560, '-560']]) {
      await sharp(src[key]).resize(w).webp({ quality: 78, effort: 6 })
        .toFile(path.join(OUT, 'atelier', `${name}${suffix}.webp`));
    }
  }
  console.log('atelier done');
}

await series();
await logo();
await atelier();
