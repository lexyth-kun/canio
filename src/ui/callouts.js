// Garis penunjuk (leader line) SVG dari titik di panel 3D ke label callout.
// Titik jangkar diproyeksikan ulang tiap frame, sehingga garis ikut panel saat miring/bergerak.
const NS = 'http://www.w3.org/2000/svg';
const KEYS = ['fabric', 'modest', 'pack'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

export class Callouts {
  constructor({ svg, root, stage }) {
    this.svg = svg;
    this.root = root;
    this.stage = stage;
    this.progress = { fabric: 0, modest: 0, pack: 0 };
    this.anchors = null;
    this.items = KEYS.map((key, i) => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', `cl cl--${key}`);
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('class', 'cl__path');
      const halo = document.createElementNS(NS, 'circle');
      halo.setAttribute('class', 'cl__halo');
      halo.setAttribute('r', '13');
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('class', 'cl__dot');
      dot.setAttribute('r', '4.5');
      const end = document.createElementNS(NS, 'circle');
      end.setAttribute('class', 'cl__end');
      end.setAttribute('r', '2.5');
      g.append(path, halo, dot, end);
      svg.appendChild(g);
      return { key, i, g, path, halo, dot, end, label: root.querySelector(`[data-callout="${key}"]`) };
    });
    this._a = { x: 0, y: 0 };
  }

  setAnchors(anchors) {
    this.anchors = anchors;
  }

  update() {
    const any = KEYS.some((k) => this.progress[k] > 0.001);
    this.svg.style.visibility = any ? 'visible' : 'hidden';
    if (!any || !this.anchors) {
      for (const it of this.items) it.label.style.opacity = '0';
      return;
    }
    // Tanpa panggung 3D tidak ada titik untuk ditunjuk: cukup tampilkan keterangannya.
    if (!this.stage) {
      this.svg.style.visibility = 'hidden';
      for (const it of this.items) it.label.style.opacity = smooth(0.3, 1, this.progress[it.key]).toFixed(3);
      return;
    }
    const mobile = this.stage.layout.mobile;
    const sr = this.svg.getBoundingClientRect();
    for (const it of this.items) {
      const p = this.progress[it.key];
      const [u, v] = this.anchors[it.key];
      const a = this.stage.projectAnchor(u, v, this._a);
      const r = it.label.getBoundingClientRect();
      const ly = r.top - sr.top + 11;
      let d;
      let ex;
      if (mobile) {
        // Rute "selokan" di sisi kiri: horizontal -> turun -> masuk ke label.
        const gx = 12 + it.i * 5;
        ex = r.left - sr.left - 6;
        d = `M${a.x},${a.y} L${gx},${a.y} L${gx},${ly} L${ex},${ly}`;
      } else {
        const left = r.left + r.width / 2 - sr.left < a.x;
        ex = left ? r.right - sr.left + 10 : r.left - sr.left - 10;
        const elbow = left ? ex + 46 : ex - 46;
        d = `M${a.x},${a.y} L${elbow},${ly} L${ex},${ly}`;
      }
      it.path.setAttribute('d', d);
      const len = it.path.getTotalLength();
      const drawT = smooth(0, 0.7, p);
      it.path.style.strokeDasharray = `${len}`;
      it.path.style.strokeDashoffset = `${len * (1 - drawT)}`;
      const dotT = smooth(0, 0.25, p);
      it.dot.setAttribute('cx', a.x);
      it.dot.setAttribute('cy', a.y);
      it.dot.style.opacity = dotT;
      it.halo.setAttribute('cx', a.x);
      it.halo.setAttribute('cy', a.y);
      it.halo.style.opacity = dotT * 0.9;
      it.end.setAttribute('cx', ex);
      it.end.setAttribute('cy', ly);
      it.end.style.opacity = smooth(0.6, 0.75, p);
      const labT = smooth(0.45, 1, p);
      it.label.style.opacity = labT.toFixed(3);
      it.label.style.transform = `translate3d(0, ${((1 - labT) * 14).toFixed(2)}px, 0)`;
    }
  }
}
