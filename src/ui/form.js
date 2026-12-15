import { waLink } from '../data/series.js';
import { enhanceSelects } from './select.js';

// Formulir mitra: tidak mengirim data ke server, hanya merangkai pesan WhatsApp.
export function initMitraForm(form) {
  if (!form) return;
  enhanceSelects(form, { theme: 'atelier' });
  const err = form.querySelector('[data-form-error]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const toko = String(fd.get('toko') || '').trim();
    const kota = String(fd.get('kota') || '').trim();
    const fields = [
      [form.elements.toko, toko],
      [form.elements.kota, kota],
    ];
    let firstBad = null;
    for (const [el, val] of fields) {
      el.setAttribute('aria-invalid', val ? 'false' : 'true');
      if (!val && !firstBad) firstBad = el;
    }
    if (firstBad) {
      err.hidden = false;
      firstBad.focus();
      return;
    }
    err.hidden = true;
    const seri = fd.getAll('seri').map(String);
    const lines = [
      'Halo Admin Canio, saya ingin mengajukan kemitraan grosir (dari lookbook canio.biz.id).',
      '',
      `Nama toko: ${toko}`,
      `Kota: ${kota}`,
      `Jenis usaha: ${fd.get('usaha') || '-'}`,
      `Seri yang diminati: ${seri.length ? seri.join(', ') : 'belum ditentukan, mohon rekomendasi'}`,
      `Perkiraan jumlah: ${fd.get('jumlah') || 'belum tahu, mohon saran admin'}`,
    ];
    const note = String(fd.get('catatan') || '').trim();
    if (note) lines.push(`Catatan: ${note}`);
    lines.push('', 'Mohon dikirimkan price list grosir dan isi paket per seri. Terima kasih.');
    const url = waLink(lines.join('\n'));
    // Catatan: window.open(..., 'noopener') selalu mengembalikan null, jadi opener diputus manual.
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    else window.location.href = url;
  });
}
