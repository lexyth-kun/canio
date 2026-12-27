import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PANEL, createCurvedPanelGeometry, createPanelMaterial, panelPoint } from './panel.js';
import { createTravertineTextures } from './travertine.js';
import { attachSeriesModels } from '../modelLoader.js';

const TAU = Math.PI * 2;
const RING_R = 3.7;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const PED_TOP = -PANEL.h / 2 + 0.045; // permukaan atas pedestal: dudukan manekin berdiri di sini
const STEP_DOWN = 0.46; // manekin yang tidak dipilih berdiri di lantai

export class Stage {
  constructor({ canvas, container, series }) {
    this.canvas = canvas;
    this.container = container;
    this.series = series;
    this.N = series.length;
    this.STEP = TAU / this.N;

    // Nilai yang digerakkan GSAP / ScrollTrigger.
    this.state = { intro: 0, focus: 0, exit: 0 };

    this.active = 0;
    this.ringAngle = 0;
    this.ringTarget = 0;
    this.ringVel = 0;
    this.dragging = false;
    this.motion = true;
    this.time = 0;
    this.visible = true;
    this.onActive = () => {};
    this.onFrame = () => {};

    this.size = { w: 1, h: 1 };
    this.pointer = { x: 0, y: 0 };
    this.par = { x: 0, y: 0 };
    this.layout = { mobile: false, focusFrac: 0.6, focusNdc: new THREE.Vector2(0, 0), tiltY: -0.32 };

    this._v = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._q = new THREE.Quaternion();
    this._q2 = new THREE.Quaternion();
    this._qi = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._focusPos = new THREE.Vector3();
    this._focusQuat = new THREE.Quaternion();
  }

  init() {
    // Cek WebGL2 dulu: tanpa dukungan, halaman memakai fallback foto tanpa error konsol.
    try {
      const probe = document.createElement('canvas');
      if (!probe.getContext('webgl2')) return false;
    } catch (e) {
      return false;
    }
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      return false;
    }
    if (!renderer.getContext()) return false;
    this.renderer = renderer;
    const mobileish = Math.min(window.innerWidth, window.innerHeight) < 720;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileish ? 1.75 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setClearColor(0x000000, 0);

    const scene = (this.scene = new THREE.Scene());
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.62;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

    this._lights();
    this._pedestal();
    this._ring();
    this._dust();
    this._loadTextures();

    this.resize();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.container);
    this._bindDrag();

    attachSeriesModels(this.slots).catch(() => {});
    return true;
  }

  // ---------------------------------------------------------------- build
  _lights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xfff7ea, 0xd8c3a5, 0.75));
    const key = (this.key = new THREE.DirectionalLight(0xfff0db, 2.3));
    key.position.set(2.6, 7.5, 6.2);
    key.target.position.set(0, PED_TOP, -0.6);
    key.castShadow = true;
    const sm = Math.min(window.innerWidth, window.innerHeight) < 720 ? 1024 : 2048;
    key.shadow.mapSize.set(sm, sm);
    const c = key.shadow.camera;
    c.left = -6;
    c.right = 6;
    c.top = 6;
    c.bottom = -6;
    c.near = 1;
    c.far = 24;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 5;
    s.add(key, key.target);
    const fill = new THREE.DirectionalLight(0xf3e8d2, 0.7);
    fill.position.set(-5, 2.5, 3);
    s.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.9);
    rim.position.set(-1, 4, -6);
    s.add(rim);
  }

  _pedestal() {
    const { map, bump } = createTravertineTextures(this.renderer);
    const side = map.clone();
    side.repeat.set(3, 1);
    const sideBump = bump.clone();
    sideBump.repeat.set(3, 1);
    const trav = new THREE.MeshStandardMaterial({
      map: side,
      bumpMap: sideBump,
      bumpScale: 1.4,
      roughness: 0.82,
      metalness: 0,
      color: 0xffffff,
    });
    const travTop = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.1, roughness: 0.7 });
    const brass = (this.brass = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D2AE68'),
      metalness: 1,
      roughness: 0.24,
      envMapIntensity: 1.25,
    }));

    const g = (this.pedestal = new THREE.Group());
    g.position.set(0, PED_TOP, 0);
    const add = (geo, mat, y, rx = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.y = y;
      m.rotation.x = rx;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    // Lempeng atas, badan, dan undakan dasar (travertine) + cincin kuningan.
    add(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 128), [trav, travTop, travTop], -0.03);
    add(new THREE.TorusGeometry(0.803, 0.016, 20, 180), brass, -0.063, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.71, 0.74, 0.34, 128), [trav, travTop, travTop], -0.23);
    add(new THREE.TorusGeometry(0.742, 0.011, 16, 180), brass, -0.398, Math.PI / 2);
    add(new THREE.CylinderGeometry(1.0, 1.03, 0.09, 128), [trav, travTop, travTop], -0.445);
    add(new THREE.TorusGeometry(1.002, 0.009, 16, 200), brass, -0.401, Math.PI / 2);
    // Inlay kuningan di permukaan atas.
    const inlay = add(new THREE.RingGeometry(0.55, 0.562, 160), brass, 0.0015, -Math.PI / 2);
    inlay.castShadow = false;
    this.scene.add(g);

    // Lantai: hanya menangkap bayangan (latar ivory tetap dari CSS).
    const floorY = PED_TOP - 0.49;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ color: new THREE.Color('#4a3a2e'), opacity: 0.13 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = floorY;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.floor = floor;

    // Ambient occlusion lembut di bawah pedestal.
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    const grd = x.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, 'rgba(63,52,45,0.55)');
    grd.addColorStop(0.45, 'rgba(63,52,45,0.22)');
    grd.addColorStop(1, 'rgba(63,52,45,0)');
    x.fillStyle = grd;
    x.fillRect(0, 0, 256, 256);
    const aoTex = new THREE.CanvasTexture(c);
    aoTex.colorSpace = THREE.SRGBColorSpace;
    this.aoTex = aoTex;
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, toneMapped: false }),
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.set(0, floorY + 0.002, 0);
    this.scene.add(ao);
    this.ao = ao;
    this.floorY = floorY;
  }

  _ring() {
    const geo = createCurvedPanelGeometry(PANEL.w, PANEL.h, RING_R);
    this._footGeo = new THREE.PlaneGeometry(1.15, 0.62);
    this._footMat = new THREE.MeshBasicMaterial({ map: this.aoTex, transparent: true, depthWrite: false, toneMapped: false });
    const ring = (this.ring = new THREE.Group());
    ring.position.set(0, 0, -RING_R);
    this.scene.add(ring);
    this.slots = this.series.map((s, i) => {
      const pivot = new THREE.Group();
      pivot.rotation.y = i * this.STEP;
      const slot = new THREE.Group();
      slot.position.z = RING_R;
      const anim = new THREE.Group();
      const mat = createPanelMaterial({ seed: i * 0.137 });
      const panel = new THREE.Mesh(geo, mat);
      panel.castShadow = true;
      // Bayangan mengikuti siluet manekin, bukan kotak gambarnya.
      const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5, side: THREE.DoubleSide });
      panel.customDepthMaterial = depth;
      const foot = new THREE.Mesh(this._footGeo, this._footMat.clone());
      foot.rotation.x = -Math.PI / 2;
      foot.position.y = -PANEL.h / 2 + 0.012;
      anim.add(foot);
      panel.name = `panel-${s.id}`;
      anim.add(panel);
      slot.add(anim);
      pivot.add(slot);
      ring.add(pivot);
      return { id: s.id, index: i, pivot, slot, anim, panel, mat, depth, foot, sel: i === 0 ? 1 : 0, loaded: 0, tex: null };
    });
  }

  _dust() {
    const n = 150;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 9;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 4;
      pos[i * 3 + 2] = -Math.random() * 6 + 1.6;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPR: { value: this.renderer.getPixelRatio() },
        uColor: { value: new THREE.Color('#B8955A') },
        uFade: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPR;
        varying float vA;
        void main() {
          vec3 p = position;
          float band = mod(p.y + 2.0 + uTime * (0.05 + aSeed * 0.07), 4.0);
          p.y = band - 2.0;
          p.x += sin(uTime * 0.25 + aSeed * 30.0) * 0.18;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (1.6 + aSeed * 2.8) * uPR * (7.0 / -mv.z);
          vA = (0.22 + 0.4 * aSeed) * smoothstep(0.0, 0.6, band) * smoothstep(4.0, 3.2, band);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uFade;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d) * vA * uFade;
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    this.dust = new THREE.Points(g, m);
    this.dust.position.y = 0.2;
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  _loadTextures() {
    // Urutan muat: seri aktif lebih dulu, lalu tetangganya.
    const order = this.slots.map((s) => s.index).sort((a, b) => this._ringDist(a) - this._ringDist(b));
    order.forEach((i) => {
      const slot = this.slots[i];
      slot.want = this.series[i].img;
      this._texture(slot.want).then((tex) => this._apply(slot, slot.want, tex), () => {});
    });
  }

  // Satu tekstur per foto, dipakai bersama oleh panel seri yang sama.
  _texture(url) {
    this._textures ??= new Map();
    if (!this._textures.has(url)) {
      const p = new THREE.TextureLoader().loadAsync(url).then((tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
        this.renderer.initTexture(tex);
        return tex;
      });
      p.catch(() => this._textures.delete(url));
      this._textures.set(url, p);
    }
    return this._textures.get(url);
  }

  _apply(slot, url, tex) {
    if (slot.want !== url) return; // sudah diganti pilihan yang lebih baru
    if (slot.tex && slot.tex !== tex && this.motion) slot.loaded = 0.35;
    slot.depth.map = tex;
    slot.depth.needsUpdate = true;
    slot.mat.uniforms.uMap.value = tex;
    slot.tex = tex;
    slot.loadedTarget = 1;
  }

  // Ganti foto semua panel milik satu seri (pilihan warna di bagian detail).
  setImage(id, url) {
    const slots = this.slots.filter((s) => s.id === id);
    slots.forEach((s) => (s.want = url));
    this._texture(url).then((tex) => slots.forEach((s) => this._apply(s, url, tex)), () => {});
  }

  _ringDist(i) {
    const d = Math.abs(i - this.active) % this.N;
    return Math.min(d, this.N - d);
  }

  // ---------------------------------------------------------------- interaction
  _bindDrag() {
    const el = this.canvas;
    let startX = 0;
    let startTarget = 0;
    let lastX = 0;
    let lastT = 0;
    let vel = 0;
    let moved = 0;
    const down = (e) => {
      if (this.state.focus > 0.25 || (e.pointerType === 'mouse' && e.button !== 0)) return;
      this.dragging = true;
      startX = lastX = e.clientX;
      lastT = performance.now();
      startTarget = this.ringTarget;
      vel = 0;
      moved = 0;
      el.setPointerCapture?.(e.pointerId);
      this.container.classList.add('is-dragging');
    };
    const move = (e) => {
      if (!this.dragging) return;
      const now = performance.now();
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      // Satu usapan wajar di ponsel = satu seri.
      const k = (this.layout.mobile ? 1.35 : 2) / this.size.w;
      this.ringTarget = startTarget + dx * k;
      const dt = Math.max(1, now - lastT);
      vel = damp(vel, ((e.clientX - lastX) * k) / dt, 12, dt / 1000);
      lastX = e.clientX;
      lastT = now;
    };
    const up = () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.container.classList.remove('is-dragging');
      const projected = this.ringTarget + clamp(vel * 220, -this.STEP * 0.7, this.STEP * 0.7);
      const idx = Math.round(-projected / this.STEP);
      this.ringTarget = -idx * this.STEP;
      const k = ((idx % this.N) + this.N) % this.N;
      if (moved > 4 && k !== this.active) {
        this.active = k;
        this.onActive(k, 'drag');
      }
    };
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        this.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      },
      { passive: true },
    );
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  setActive(i, source = 'api') {
    const k = ((i % this.N) + this.N) % this.N;
    const base = -k * this.STEP;
    const turns = Math.round((this.ringTarget - base) / TAU);
    this.ringTarget = base + turns * TAU;
    if (k !== this.active) {
      this.active = k;
      this.onActive(k, source);
    }
  }

  setMotion(on) {
    this.motion = on;
  }

  // ---------------------------------------------------------------- layout
  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const mobile = w < 760 || aspect < 0.82;
    const cam = this.camera;
    cam.aspect = aspect;
    cam.fov = mobile ? 31 : 28;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));

    // Posisi hero: tinggi panel sebagai fraksi layar & posisi vertikalnya (NDC).
    const fH = mobile ? 0.37 : 0.45;
    const fW = mobile ? 0.5 : 0.21;
    const dist = Math.max(PANEL.h / (2 * t * fH), PANEL.w / (2 * t * aspect * fW));
    const ndcY = mobile ? 0.12 : 0.02;
    const elev = 0.06;
    const lookY = -ndcY * dist * t;
    this.camBase = { pos: new THREE.Vector3(0, lookY + dist * elev, dist), look: new THREE.Vector3(0, lookY, 0) };
    cam.position.copy(this.camBase.pos);
    cam.lookAt(this.camBase.look);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    this.layout = {
      mobile,
      focusFrac: mobile ? 0.46 : 0.6,
      focusNdc: new THREE.Vector2(0, mobile ? 0.205 : -0.02),
      tiltY: mobile ? -0.24 : -0.34,
      dist,
    };
    this.dust.material.uniforms.uPR.value = this.renderer.getPixelRatio();
  }

  _computeFocusPose() {
    const cam = this.camera;
    const L = this.layout;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = PANEL.h / (2 * t * L.focusFrac);
    const halfH = d * t;
    const halfW = halfH * cam.aspect;
    const e = cam.matrixWorld.elements;
    const right = this._v.set(e[0], e[1], e[2]).normalize();
    const up = this._v2.set(e[4], e[5], e[6]).normalize();
    const fwd = new THREE.Vector3(-e[8], -e[9], -e[10]).normalize();
    this._focusPos
      .copy(cam.position)
      .addScaledVector(fwd, d)
      .addScaledVector(right, L.focusNdc.x * halfW)
      .addScaledVector(up, L.focusNdc.y * halfH);
    const wob = this.motion ? Math.sin(this.time * 0.45) * 0.09 : 0;
    this._e.set(-0.05, L.tiltY + wob, 0.04);
    this._focusQuat.copy(cam.quaternion).multiply(this._q.setFromEuler(this._e));
  }

  // ---------------------------------------------------------------- frame
  update(dt) {
    dt = Math.min(dt, 0.05);
    if (this.motion) this.time += dt;
    const st = this.state;
    const focus = easeInOut(clamp(st.focus, 0, 1));

    // Rotasi cincin (pegas) + kecepatan untuk kibaran kain.
    const prev = this.ringAngle;
    this.ringAngle = this.dragging
      ? damp(this.ringAngle, this.ringTarget, 18, dt)
      : damp(this.ringAngle, this.ringTarget, this.motion ? 6.5 : 30, dt);
    const v = (this.ringAngle - prev) / Math.max(dt, 1e-4);
    this.ringVel = damp(this.ringVel, v, 10, dt);
    const idle = this.motion ? Math.sin(this.time * 0.32) * 0.018 : 0;
    this.ring.rotation.y = this.ringAngle + idle * (1 - focus);
    this.ring.position.y = -focus * 0.55 - (1 - st.intro) * 0.6;
    this.ring.scale.setScalar(1 - 0.1 * focus);

    // Ponsel: pedestal turun keluar frame saat bedah seri agar callout di bawah tetap bersih.
    const sink = this.layout.mobile ? 3.4 : 0.32;
    this.pedestal.position.y = PED_TOP - focus * sink - (1 - st.intro) * 0.5;
    this.ao.material.opacity = 1 - focus * (this.layout.mobile ? 1 : 0.45);
    this.floor.material.opacity = 0.13 * (1 - focus * (this.layout.mobile ? 1 : 0.5));
    this.pedestal.rotation.y = this.motion ? this.time * 0.04 : this.pedestal.rotation.y;

    // Parallax kursor halus (desktop, gerak aktif).
    const px = this.motion && !this.layout.mobile ? this.pointer.x : 0;
    const py = this.motion && !this.layout.mobile ? this.pointer.y : 0;
    this.par.x = damp(this.par.x, px, 3, dt);
    this.par.y = damp(this.par.y, py, 3, dt);
    const cam = this.camera;
    cam.position.copy(this.camBase.pos);
    cam.position.x += this.par.x * 0.32;
    cam.position.y += this.par.y * 0.16;
    cam.lookAt(this.camBase.look);
    cam.updateMatrixWorld();

    this.scene.updateMatrixWorld();
    this._computeFocusPose();

    const camPos = this.camera.position;
    const flutterBase = this.motion ? 0.012 : 0;
    const flutterSpin = Math.min(Math.abs(this.ringVel) * 0.045, 0.07);

    for (const s of this.slots) {
      const isActive = s.index === this.active;
      s.sel = damp(s.sel, isActive ? 1 : 0, 5.5, dt);
      s.loaded = damp(s.loaded, s.loadedTarget || 0, 3, dt);

      // Arah hadap panel terhadap kamera -> pudar & mengecil di sisi belakang cincin.
      const wp = s.slot.getWorldPosition(this._v);
      const n = this._v2.set(0, 0, 1).applyQuaternion(s.slot.getWorldQuaternion(this._q2));
      const toCam = camPos.clone().sub(wp).normalize();
      const facing = n.dot(toCam);
      const vis = smooth(-0.05, 0.55, facing);
      const introI = smooth(0, 1, st.intro * 1.6 - this._ringDist(s.index) * 0.15);
      const w = focus * easeInOut(clamp(s.sel, 0, 1));
      const others = focus * (1 - s.sel);

      // Pose dasar (melayang) -> pose fokus (maju ke kamera + miring).
      const base = this._v.set(0, -(1 - easeInOut(clamp(s.sel, 0, 1))) * STEP_DOWN - (1 - introI) * 0.35, 0);
      const local = s.slot.worldToLocal(this._focusPos.clone());
      s.anim.position.lerpVectors(base, local, w);
      const invSlot = s.slot.getWorldQuaternion(this._q2).invert();
      const localQ = invSlot.multiply(this._focusQuat);
      s.anim.quaternion.slerpQuaternions(this._qi, localQ, w);
      const sc = (0.8 + 0.2 * smooth(-0.3, 0.7, facing)) * (1 - others * 0.18);
      s.anim.scale.setScalar(THREE.MathUtils.lerp(sc, 1, w));

      const finalVis = THREE.MathUtils.lerp(vis, 1, w) * introI * (1 - others * 0.94) * (1 - st.exit);
      const u = s.mat.uniforms;
      u.uVis.value = finalVis;
      u.uDim.value = clamp((1 - vis) * 0.55 + others * 0.25, 0, 0.85) * (1 - w);
      u.uTime.value = this.time;
      u.uLoaded.value = s.loaded;
      u.uFlutter.value = flutterBase + flutterSpin * (0.6 + 0.4 * (1 - w)) + (this.motion ? w * 0.006 : 0);
      u.uLightDir.value.copy(this.key.position).normalize();
      // Hanya panel aktif yang membayang (panel samping tidak menghasilkan bidang gelap di lantai).
      s.panel.castShadow = s.sel > 0.5 && finalVis > 0.5;
      s.foot.material.opacity = finalVis * s.loaded * (1 - w) * 0.9;
      s.panel.renderOrder = 2 + Math.round(finalVis * 10);
      s.foot.renderOrder = 1;
      if (s.model) s.model.visible = finalVis > 0.05;
    }

    this.dust.material.uniforms.uTime.value = this.time;
    this.dust.material.uniforms.uFade.value = (1 - focus * 0.5) * st.intro;

    this.renderer.render(this.scene, this.camera);
    this.onFrame();
  }

  // Proyeksi titik UV pada panel aktif ke piksel layar (untuk garis callout).
  projectAnchor(u, v, out = { x: 0, y: 0 }) {
    const s = this.slots[this.active];
    const p = panelPoint(u, v, RING_R, this._v);
    s.panel.localToWorld(p);
    p.project(this.camera);
    out.x = (p.x * 0.5 + 0.5) * this.size.w;
    out.y = (-p.y * 0.5 + 0.5) * this.size.h;
    return out;
  }

  // Titik depan badan pedestal (untuk label nama seri).
  projectPlinth(out = { x: 0, y: 0 }) {
    const p = this._v.set(0, this.pedestal.position.y - 0.23, 0.74);
    p.project(this.camera);
    out.x = (p.x * 0.5 + 0.5) * this.size.w;
    out.y = (-p.y * 0.5 + 0.5) * this.size.h;
    return out;
  }

  start() {
    if (this._running) return;
    this._running = true;
    let last = performance.now();
    this.renderer.setAnimationLoop(() => {
      const now = performance.now();
      this.update((now - last) / 1000);
      last = now;
    });
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    this.renderer.setAnimationLoop(null);
  }
}
