import * as THREE from 'three';

// Tekstur travertine prosedural: strata horizontal bergelombang + pori memanjang.
// Dibuat di canvas sekali saat start (tanpa file gambar tambahan).
function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTravertineTextures(renderer, { w = 1024, h = 512, seed = 7 } = {}) {
  const r = rand(seed);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');

  g.fillStyle = '#E9DECD';
  g.fillRect(0, 0, w, h);

  // Strata: pita horizontal lebar dengan tonalitas hangat bergantian.
  for (let i = 0; i < 70; i++) {
    const y = r() * h;
    const th = 2 + r() * 18;
    const tone = r();
    g.fillStyle =
      tone > 0.55 ? `rgba(206,186,156,${0.08 + r() * 0.16})` : `rgba(248,242,232,${0.12 + r() * 0.2})`;
    g.beginPath();
    const amp = 1 + r() * 4;
    const freq = 0.004 + r() * 0.01;
    const ph = r() * 10;
    g.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * freq + ph) * amp);
    for (let x = w; x >= 0; x -= 16) g.lineTo(x, y + th + Math.sin(x * freq + ph + 0.6) * amp);
    g.closePath();
    g.fill();
  }

  // Garis strata tipis yang lebih gelap.
  for (let i = 0; i < 46; i++) {
    const y = r() * h;
    g.strokeStyle = `rgba(170,146,112,${0.1 + r() * 0.18})`;
    g.lineWidth = 0.6 + r() * 1.2;
    g.beginPath();
    const amp = 0.5 + r() * 3;
    const ph = r() * 10;
    for (let x = 0; x <= w; x += 12) {
      const yy = y + Math.sin(x * 0.008 + ph) * amp;
      x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
    }
    g.stroke();
  }

  // Pori memanjang khas travertine.
  for (let i = 0; i < 1300; i++) {
    const x = r() * w;
    const y = r() * h;
    const rw = 0.8 + Math.pow(r(), 2.2) * 9;
    const rh = 0.4 + r() * 1.6;
    g.fillStyle = `rgba(150,124,92,${0.18 + r() * 0.42})`;
    g.beginPath();
    g.ellipse(x, y, rw, rh, (r() - 0.5) * 0.12, 0, Math.PI * 2);
    g.fill();
    if (rw > 4) {
      g.fillStyle = 'rgba(255,250,240,0.35)';
      g.beginPath();
      g.ellipse(x, y - rh * 0.9, rw * 0.8, 0.5, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Butiran halus.
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 10;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}
