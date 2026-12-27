// Gulungan kain yang terurai: satu gulungan per seri, bisa digeser ke samping.
// Motifnya memakai tekstur /assets/kain, yaitu bagian rok atau badan dari foto busana yang dibentangkan.
import * as THREE from 'three';

const W = 2.5; // lebar kain
const H = 2.5; // panjang kain saat terurai penuh
const R = 0.13; // jari-jari gulungan
const GAP = 2.95; // jarak antar gulungan
const TOP = 1.22;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));

const vertex = /* glsl */ `
  uniform float uTime, uOpen, uVel, uSeed, uMotion;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  varying float vFold;

  // x: posisi melebar, s: 0 di gulungan, 1 di ujung bawah.
  vec3 kain(float x, float s) {
    float len = s * uOpen * ${H.toFixed(2)};
    float a = smoothstep(0.0, 0.75, s) * uOpen;
    float t = uTime * uMotion;
    float f = sin(x * 3.3 + uSeed + len * 0.55 - t * 0.55) * 0.6
            + sin(x * 6.7 - uSeed * 1.7 - len * 0.9 + t * 0.4) * 0.26
            + sin(x * 1.5 + len * 1.9 - t * 0.9 + uSeed) * 0.5;
    float z = ${R.toFixed(2)} + f * 0.135 * a;
    // Ujung bawah jatuh maju seperti kain yang menyentuh meja.
    float kaki = smoothstep(0.8, 1.0, s) * uOpen;
    z += kaki * kaki * 0.34;
    float y = ${TOP.toFixed(2)} - len + kaki * kaki * 0.13 + sin(x * 2.4 + uSeed * 2.0) * 0.045 * a * s;
    // Saat digeser, bagian bawah tertinggal lalu menyusul.
    float px = x * (1.0 - 0.055 * a) - uVel * s * s * 0.55 + sin(t * 0.7 + len * 1.6 + uSeed) * 0.022 * a;
    return vec3(px, y, z);
  }

  void main() {
    float s = 1.0 - uv.y;
    float x = position.x;
    vec3 p = kain(x, s);
    float e = 0.012;
    vec3 tx = kain(x + e, s) - p;
    vec3 ty = p - kain(x, min(s + e, 1.02));
    vN = normalize(normalMatrix * cross(tx, ty));
    vFold = (p.z - ${R.toFixed(2)}) * 3.2;
    vUv = vec2(uv.x, uv.y * uOpen);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vP = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap, uPrev;
  uniform float uMix, uLoaded, uDim;
  uniform vec3 uPaper;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  varying float vFold;

  void main() {
    vec3 n = normalize(vN);
    bool balik = !gl_FrontFacing;
    if (balik) n = -n;
    // Ganti warna menyapu dari atas ke bawah.
    float sapu = smoothstep(0.0, 0.18, uMix * 1.2 - (1.0 - vUv.y));
    vec3 motif = mix(texture2D(uPrev, vUv).rgb, texture2D(uMap, vUv).rgb, sapu);
    motif = mix(uPaper, motif, uLoaded);

    vec3 V = normalize(-vP);
    vec3 L = normalize(vec3(-0.45, 0.75, 0.85));
    float d = dot(n, L);
    float terang = 0.6 + 0.5 * max(d, 0.0) + 0.1 * vFold;
    // Kilau sutra: pita cahaya mengikuti arah lipatan vertikal.
    vec3 T = normalize(cross(n, vec3(1.0, 0.0, 0.0)));
    vec3 Hf = normalize(L + V);
    float th = dot(normalize(cross(T, n)), Hf);
    float sutra = pow(sqrt(max(0.0, 1.0 - th * th)), 42.0) * max(dot(n, Hf), 0.0);
    float kilap = pow(max(dot(n, Hf), 0.0), 22.0);
    float tepi = pow(1.0 - max(dot(n, V), 0.0), 3.0);

    vec3 c = motif * terang;
    c += (motif * 0.6 + 0.12) * (sutra * 0.22 + kilap * 0.3);
    c += motif * tepi * 0.35;
    if (balik) c = motif * 0.55 + 0.05;
    c = mix(c, uPaper, uDim);
    // Kelim tipis di tepi kain.
    float kelim = smoothstep(0.012, 0.007, min(vUv.x, 1.0 - vUv.x)) + smoothstep(0.014, 0.009, vUv.y);
    c *= 1.0 - 0.16 * clamp(kelim, 0.0, 1.0);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

export class Kain {
  constructor({ canvas, container, series }) {
    this.canvas = canvas;
    this.container = container;
    this.series = series;
    this.N = series.length;
    this.off = 0;
    this.target = 0;
    this.vel = 0;
    this.active = 0;
    this.time = 0;
    this.motion = true;
    this.shown = false;
    this.onActive = () => {};
    this.textures = new Map();
  }

  init() {
    try {
      if (!document.createElement('canvas').getContext('webgl2')) return false;
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    } catch {
      return false;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xfff7ea, 0xb99e7c, 2.2));
    const key = new THREE.DirectionalLight(0xfff0db, 2.4);
    key.position.set(-2, 4, 5);
    this.scene.add(key);
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
    this._build();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.container);
    this._drag();
    return true;
  }

  _build() {
    const kecil = window.innerWidth < 760;
    const geo = new THREE.PlaneGeometry(W, H, kecil ? 90 : 130, kecil ? 60 : 84);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
    // Gulungan: u mengikuti lebar kain, v melingkar.
    const roll = new THREE.CylinderGeometry(R, R, W * 0.998, 48, 1, true);
    roll.rotateZ(Math.PI / 2);
    const p = roll.attributes.position;
    const uv = roll.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, 0.72 + uv.getX(i) * 0.26);
    const wood = new THREE.MeshStandardMaterial({ color: 0x9a6b42, roughness: 0.55 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc8a96a, roughness: 0.38, metalness: 0.35 });
    const rod = new THREE.CylinderGeometry(0.045, 0.045, W + 0.26, 20);
    rod.rotateZ(Math.PI / 2);
    const knob = new THREE.SphereGeometry(0.075, 24, 16);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(63,45,32,.5)');
    gr.addColorStop(0.55, 'rgba(63,45,32,.2)');
    gr.addColorStop(1, 'rgba(63,45,32,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(c);
    const blank = new THREE.DataTexture(new Uint8Array([243, 232, 210, 255]), 1, 1);
    blank.needsUpdate = true;

    this.items = this.series.map((s, i) => {
      const g = new THREE.Group();
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: blank },
          uPrev: { value: blank },
          uMix: { value: 1 },
          uLoaded: { value: 0 },
          uDim: { value: 0 },
          uTime: { value: 0 },
          uOpen: { value: 0.12 },
          uVel: { value: 0 },
          uSeed: { value: i * 1.37 },
          uMotion: { value: 1 },
          uPaper: { value: new THREE.Color('#F3E8D2') },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        side: THREE.DoubleSide,
      });
      const cloth = new THREE.Mesh(geo, mat);
      const rollMat = new THREE.MeshStandardMaterial({ color: 0xf3e8d2, roughness: 0.5 });
      const drum = new THREE.Mesh(roll, rollMat);
      const bar = new THREE.Mesh(rod, wood);
      const k1 = new THREE.Mesh(knob, brass);
      const k2 = new THREE.Mesh(knob, brass);
      k1.position.x = -(W / 2 + 0.15);
      k2.position.x = W / 2 + 0.15;
      for (const m of [drum, bar, k1, k2]) m.position.y = TOP;
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(W * 1.35, 1),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 }),
      );
      sh.position.z = -0.5;
      sh.renderOrder = -1;
      k1.position.y = k2.position.y = TOP;
      g.add(sh, cloth, drum, bar, k1, k2);
      this.scene.add(g);
      return { g, mat, rollMat, drum, sh, open: 0.12, want: s.items[0].kain, loaded: 0, tex: null };
    });
  }

  _texture(url) {
    if (!this.textures.has(url)) {
      const p = new THREE.TextureLoader().loadAsync(url).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
        t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        return t;
      });
      p.catch(() => this.textures.delete(url));
      this.textures.set(url, p);
    }
    return this.textures.get(url);
  }

  _load(it) {
    const url = it.want;
    if (it.url === url) return;
    it.url = url;
    this._texture(url).then(
      (t) => {
        if (it.want !== url) return;
        const u = it.mat.uniforms;
        u.uPrev.value = it.tex || t;
        u.uMap.value = t;
        u.uMix.value = it.tex && this.motion ? 0 : 1;
        it.tex = t;
        it.rollMat.map = t;
        it.rollMat.color.set(0xffffff);
        it.rollMat.needsUpdate = true;
      },
      () => (it.url = null),
    );
  }

  setColor(i, url) {
    this.items[i].want = url;
    if (this.shown) this._load(this.items[i]);
  }

  go(i) {
    let d = (((i - this.target) % this.N) + this.N) % this.N;
    if (d > this.N / 2) d -= this.N;
    this.target = Math.round(this.target + d);
    this._sync();
  }

  _sync() {
    const k = ((Math.round(this.target) % this.N) + this.N) % this.N;
    if (k !== this.active) {
      this.active = k;
      this.onActive(k);
    }
  }

  _drag() {
    const el = this.canvas;
    let on = false;
    let x0 = 0;
    let t0 = 0;
    let lx = 0;
    let lt = 0;
    let v = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      on = true;
      x0 = lx = e.clientX;
      lt = performance.now();
      t0 = this.target;
      v = 0;
      el.setPointerCapture?.(e.pointerId);
      this.container.classList.add('is-dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!on) return;
      const now = performance.now();
      this.target = t0 - ((e.clientX - x0) / this.w) * (this.lebar / GAP);
      v = 0.7 * v + 0.3 * ((e.clientX - lx) / Math.max(1, now - lt));
      lx = e.clientX;
      lt = now;
    });
    const up = () => {
      if (!on) return;
      on = false;
      this.container.classList.remove('is-dragging');
      const lempar = clamp((-v * 190) / this.w, -0.6, 0.6) * (this.lebar / GAP);
      this.target = Math.round(this.target + lempar);
      this._sync();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.w = w;
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    // Kain aktif selalu utuh: tinggi 3 unit, lebar minimal 3 unit di ponsel.
    const d = Math.max(3.1 / (2 * t), 3.05 / (2 * t * cam.aspect));
    cam.position.set(0, 0.12, d);
    cam.lookAt(0, 0.0, 0);
    cam.updateProjectionMatrix();
    this.lebar = 2 * t * d * cam.aspect;
    if (!this.running) this.update(0);
  }

  update(dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    const prev = this.off;
    this.off = this.motion ? damp(this.off, this.target, 7, dt) : this.target;
    const kec = dt > 0 ? ((this.off - prev) * GAP) / dt : 0;
    this.vel = this.motion ? damp(this.vel, clamp(kec * -0.16, -1, 1), 9, dt) : 0;
    const n = this.N;
    this.items.forEach((it, i) => {
      let d = (((i - this.off) % n) + n) % n;
      if (d > n / 2) d -= n;
      const x = d * GAP;
      const lihat = Math.abs(x) < this.lebar / 2 + W * 0.8;
      it.g.visible = lihat;
      if (!lihat) return;
      if (this.shown) this._load(it);
      it.g.position.x = x;
      it.g.position.z = -Math.min(Math.abs(d), 1.5) * 0.35;
      const dekat = clamp(1 - Math.abs(d), 0, 1);
      const buka = this.shown && it.tex ? 0.66 + 0.34 * dekat : 0.1;
      it.open = this.motion ? damp(it.open, buka, 2.6, dt) : buka;
      const u = it.mat.uniforms;
      it.loaded = this.motion ? damp(it.loaded, it.tex ? 1 : 0, 5, dt) : it.tex ? 1 : 0;
      u.uLoaded.value = it.loaded;
      u.uMix.value = this.motion ? Math.min(1, u.uMix.value + dt * 1.25) : 1;
      u.uOpen.value = it.open;
      u.uVel.value = -this.vel;
      u.uTime.value = this.time;
      u.uMotion.value = this.motion ? 1 : 0;
      u.uDim.value = (1 - dekat) * 0.07;
      const r = 1.28 - 0.28 * it.open;
      it.drum.scale.set(1, r, r);
      it.drum.rotation.x = it.open * 9;
      const L = it.open * H;
      it.sh.scale.y = L * 1.35;
      it.sh.position.y = TOP - L * 0.55;
    });
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    this.shown = true;
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    this.renderer.setAnimationLoop(() => {
      const now = performance.now();
      this.update((now - last) / 1000);
      last = now;
    });
  }

  stop() {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }
}
