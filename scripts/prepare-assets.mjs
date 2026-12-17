import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { SERIES } from '../src/data/series.js';

const desktop = path.join(os.homedir(), 'Desktop');
const catalog = process.env.CANIO_CATALOG || path.join(desktop, '03_Laporan-PKL-UMT/Fokus Website/Aset_Karya_Asli_Klien/02_Canio-Boutique');
const work = process.env.CANIO_WORK || path.join(desktop, '04_Proyek-Web-dan-Portfolio/adrianmuthi/assets/work');
const files = {
  sage: 'ChatGPT Image Sep 7, 2026, 07_12_45 AM (4).png',
  rose: 'ChatGPT Image Sep 5, 2026, 09_34_58 AM (2).png',
  midnight: 'ChatGPT Image Sep 5, 2026, 09_34_58 AM (4).png',
  mocha: 'ChatGPT Image Sep 5, 2026, 09_34_59 AM (9).png',
  trio: 'ChatGPT Image Sep 5, 2026, 09_34_59 AM (8).png',
  naura: 'ChatGPT Image 26 Agu 2026, 11.17.52 (1).png',
  aurelia: 'canio-1.webp',
  signature: 'canio-2.webp',
};
const input = key => sharp(path.join(files[key].endsWith('webp') ? work : catalog, files[key]));
const svg = (w, h, content) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${content}</svg>`);

// Paths only clip the garment pixels from the supplied posters, in source coordinates.
const clips = {
  'tanaya-sage': {
    key: 'sage', height: 936,
    d: 'M377 309 Q407 339 444 309 L464 324 L514 348 Q522 350 524 362 L582 677 Q586 692 581 710 L593 747 L553 761 L544 735 Q605 1017 686 1200 Q633 1230 560 1228 Q412 1243 377 1236 Q310 1240 256 1244 Q191 1240 106 1217 Q201 975 267 758 L258 761 L215 746 L225 709 Q216 690 225 657 L289 369 Q291 345 307 341 L362 322 Z',
  },
  'tanaya-rose': {
    key: 'rose', height: 936,
    d: 'M449 589 Q473 604 500 589 L517 603 L554 615 Q564 618 567 638 L609 838 Q613 858 606 874 L609 902 L584 909 L578 908 Q612 1116 642 1262 L625 1270 L625 1283 Q589 1291 550 1281 L407 1281 Q364 1282 309 1267 Q338 1082 375 907 L369 910 L341 902 L345 872 Q339 859 345 831 L385 632 Q386 618 398 615 L435 603 Z',
  },
  'tanaya-midnight': {
    key: 'midnight', height: 1030, detail: true,
    d: 'M264 175 Q304 222 364 179 L391 199 L449 221 Q462 228 466 253 L530 584 Q538 650 522 677 L515 725 L511 723 L539 938 L55 938 L109 690 L103 656 Q69 577 82 501 Q110 365 160 229 Q164 215 181 211 L233 196 Z',
  },
  'tanaya-mocha': {
    key: 'mocha', height: 1030, detail: true,
    d: 'M235 180 Q280 226 335 181 L364 201 L426 225 Q444 230 449 259 Q499 451 515 581 Q518 657 496 709 L485 763 L469 766 L496 936 L47 936 L80 758 L73 755 L70 694 Q41 622 51 559 Q73 420 115 250 Q118 226 139 221 L200 203 Z',
  },
  'signature-plum': {
    key: 'signature', height: 765,
    d: 'M397 356 Q402 317 432 315 L439 305 Q487 323 563 307 Q621 298 641 312 L642 329 L653 333 L656 373 L664 379 L667 403 L686 446 L687 635 L662 637 L652 584 L652 677 L648 708 L367 702 L371 666 L364 660 L386 500 L397 408 Q382 383 397 356Z',
  },
};

async function portrait({key, height, d, detail}) {
  const src = input(key);
  const size = await src.metadata();
  const mask = svg(size.width, size.height, `<path fill="white" d="${d}"/>`);
  const clipped = await src.ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const item = await sharp(clipped).trim({ threshold: 1 }).resize({ height }).png().toBuffer({ resolveWithObject: true });
  const top = detail ? 50 : Math.round((1080 - height) / 2);
  const left = Math.round((720 - item.info.width) / 2);
  const paper = svg(720, 1080, `<defs><linearGradient id="p" x2=".7" y2="1">
    <stop stop-color="#f8f0e3"/><stop offset=".6" stop-color="#ebdcc7"/><stop offset="1" stop-color="#dbc5ae"/>
    </linearGradient></defs><rect width="720" height="1080" fill="url(#p)"/>`);
  const shade = await sharp(item.data).linear([0,0,0,0.23],[68,40,22,0]).png().toBuffer();
  const shadow = await sharp({ create: {width:720, height:1080, channels:4, background:'#0000'} })
    .composite([{input:shade,top:top+18,left:left+8}]).png().toBuffer();
  return sharp(paper).composite([{input:await sharp(shadow).blur(18).png().toBuffer()},{input:item.data,top,left}]).png().toBuffer();
}

async function savePair(dir, name, buffer, widths) {
  for (const [i,w] of widths.entries()) {
    const dest = path.join('public/assets', dir, name + (i ? '-' + w : '') + '.webp');
    await sharp(buffer).resize(w).webp({ quality: i ? 83 : 87, effort: 6, smartSubsample: true }).toFile(dest);
  }
}
const crop = (key, left, top, width, height) => input(key).extract({ left, top, width, height }).png().toBuffer();
for (const dir of ['series','atelier']) await mkdir(path.join('public/assets',dir),{recursive:true});

const crops = {
  aurelia: ['aurelia', 263, 321, 544, 816],
  naura: ['naura', 648, 882, 298, 447],
};
for (const {id} of SERIES) {
  const photo = clips[id] ? await portrait(clips[id]) : await crop(...crops[id]);
  await savePair('series', id, photo, [720,480]);
}

await savePair('atelier','tanaya-trio',await crop('trio',0,305,940,752),[940,560]);
await savePair('atelier','aurelia-hanger',await crop('aurelia',107,326,870,396),[870,560]);
await savePair('atelier','signature-fold',await crop('signature',16,279,1036,440),[1036,560]);

// Shared link images use the same product-only pictures as the gallery.
const logo = await sharp('public/assets/brand/canio-logo-gold.webp').resize(274).png().toBuffer({resolveWithObject:true});
const images = [{input:logo.data,left:40,top:Math.round((630-logo.info.height)/2)}];
for (const [i,id] of ['tanaya-sage','tanaya-midnight','tanaya-rose'].entries()) {
  const image = await sharp('public/assets/series/'+id+'.webp').resize(260,390).png().toBuffer();
  images.push({input:image,left:354+i*270,top:120});
}
const banner = sharp({create:{width:1200,height:630,channels:3,background:'#392d25'}}).composite(images);
await banner.clone().jpeg({quality:90,mozjpeg:true}).toFile('public/og-image.jpg');
await banner.png({compressionLevel:9}).toFile('public/preview.png');
