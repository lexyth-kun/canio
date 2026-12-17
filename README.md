# canio.biz.id — Lookbook Katalog Grosir Canio Boutique

Microsite lookbook grosir B2B Canio Boutique (Sukabumi) dengan panggung 3D yang dikendalikan scroll.
Struktur 6 blok mengikuti Tabel 4.3 laporan PKL: hero koleksi → navigasi seri → grid 7 pilihan →
kartu produk (kain & warna) → ketentuan grosir → CTA WhatsApp mitra distributor.

## Stack
Vite 8 · three.js (WebGL + shader GLSL kustom) · GSAP ScrollTrigger · Lenis · font self-host
(Playfair Display + DM Sans via @fontsource). Tanpa framework UI.

## Perintah
```bash
npm install
npm run dev       # http://localhost:4182
npm run build     # -> dist/ statis
npm run preview   # pratinjau dist di port 4182
npm run assets    # ulang konversi desain katalog -> WebP (butuh folder sumber Laporan PKL lokal)
```

## Deploy Cloudflare Pages
Build command `npm run build`, output `dist`, Node 22 (lihat `.node-version`).
`public/_headers` mengatur cache (JS/CSS ber-hash di `/_app/` immutable 1 tahun, WebP 30 hari)
dan header keamanan. `404.html` otomatis dipakai Pages untuk URL yang tidak ada.

## Struktur
- `src/data/series.js` — data 7 pilihan (nama, deskripsi kain dari foto, warna, titik callout). Sumber
  tunggal untuk panggung 3D, grid, form, dan JSON-LD (di-render statis saat build oleh `vite.config.js`).
- `src/data/content.js` — langkah pemesanan & FAQ (tanpa angka harga/minimum order).
- `src/stage/` — panggung three.js: panel lookbook melengkung (`panel.js`, shader), travertine
  prosedural (`travertine.js`), cincin + pedestal + kamera (`Stage.js`).
- `src/ui/callouts.js` — leader line SVG yang mengikuti titik di panel 3D.
- `src/modelLoader.js` — pemuat GLB (lihat bawah).

## Model .glb (opsional)
1. Taruh `public/assets/models/<id-seri>.glb` (`tanaya-sage.glb`, `aurelia.glb`, ...).
2. Set `enableGlbModels: true` di `src/modelLoader.js`.
Model diskalakan setinggi panel dan dimasukkan ke grup animasi yang sama, jadi ikut rotasi cincin,
fokus, dan tilt ScrollTrigger. Selama flag `false`, tidak ada request `.glb` sama sekali.

## Foto produk

`npm run assets` membaca desain Tanaya dan Naura Heritage dari `CANIO_CATALOG` serta
`canio-1.webp` dan `canio-2.webp` dari `CANIO_WORK`. Lokasi bawaan ada di
`scripts/prepare-assets.mjs`. Skrip memotong bagian produk, menyiapkan dua resolusi
WebP untuk panggung dan katalog, serta membuat ulang gambar berbagi dan pratinjau.
Periksa kembali area potong jika desain sumber berubah.
