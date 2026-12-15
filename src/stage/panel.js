import * as THREE from 'three';

export const PANEL = { w: 1.62, h: 2.43, radius: 0.07 };

// Bidang dilengkungkan mengikuti silinder cincin (radius R) dengan normal analitik.
export function createCurvedPanelGeometry(w, h, R, sx = 36, sy = 64) {
  const g = new THREE.PlaneGeometry(w, h, sx, sy);
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const th = pos.getX(i) / R;
    pos.setX(i, R * Math.sin(th));
    pos.setZ(i, R * Math.cos(th) - R);
    nor.setXYZ(i, Math.sin(th), 0, Math.cos(th));
  }
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

// Titik lokal di permukaan panel melengkung dari koordinat UV (v: bawah->atas).
export function panelPoint(u, v, R, out = new THREE.Vector3()) {
  const x = (u - 0.5) * PANEL.w;
  const th = x / R;
  return out.set(R * Math.sin(th), (v - 0.5) * PANEL.h, R * Math.cos(th) - R);
}

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uFlutter;
  uniform float uSeed;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vPosW;

  void main() {
    vUv = uv;
    vec3 p = position;
    // Kain "menggantung" dari tepi atas: ayunan membesar ke arah bawah.
    float hang = pow(1.0 - uv.y, 1.5);
    float ph1 = uv.y * 7.0 - uTime * 1.7 + uSeed * 6.2831 + uv.x * 2.2;
    float ph2 = uv.y * 13.0 + uTime * 2.4 + uSeed * 3.1 - uv.x * 1.3;
    float w = sin(ph1) * 0.6 + sin(ph2) * 0.25;
    float dw = cos(ph1) * 4.2 + cos(ph2) * 3.25;
    p += normal * w * hang * uFlutter;

    vec4 wp = modelMatrix * vec4(p, 1.0);
    vPosW = wp.xyz;
    vec3 nW = normalize(mat3(modelMatrix) * normal);
    vec3 upW = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0));
    float slope = dw * hang * uFlutter / uSize.y;
    vN = normalize(nW - upW * slope * 1.6);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uLoaded;
  uniform float uVis;
  uniform float uSel;
  uniform float uDim;
  uniform float uTime;
  uniform float uRadius;
  uniform vec2 uSize;
  uniform vec3 uLightDir;
  uniform vec3 uPaper;
  uniform vec3 uIvory;
  uniform vec3 uGold;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vPosW;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = sdRoundBox(p, uSize * 0.5, uRadius);
    float aa = max(fwidth(d), 1e-4);
    float mask = 1.0 - smoothstep(-aa, aa, d);
    float alpha = mask * uVis;
    if (alpha < 0.003) discard;

    vec3 photo = texture2D(uMap, vUv).rgb;
    float sh = 0.5 + 0.5 * sin((vUv.x + vUv.y) * 6.0 - uTime * 2.0);
    vec3 paper = uPaper * (0.95 + 0.05 * sh);
    vec3 base = mix(paper, photo, uLoaded);

    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    vec3 V = normalize(cameraPosition - vPosW);
    vec3 L = normalize(uLightDir);
    float ndl = max(dot(n, L), 0.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(n, H), 0.0), 64.0);
    float fres = pow(1.0 - max(dot(n, V), 0.0), 3.0);

    vec3 col = base * (0.86 + 0.18 * ndl);
    col += spec * 0.14 * vec3(1.0, 0.95, 0.86);
    col += fres * uGold * 0.12;

    // Garis tepi emas tipis di dalam bingkai (gaya cetak lookbook).
    float inset = uSize.x * 0.05;
    float key = 1.0 - smoothstep(0.0, aa * 1.5, abs(d + inset) - 0.0022);
    col = mix(col, uGold * 1.15, key * (0.25 + 0.45 * uSel) * uLoaded);

    if (!gl_FrontFacing) col = uPaper * (0.9 + 0.1 * ndl);

    col += (hash(vUv * vec2(900.0, 1300.0) + fract(uTime * 0.37)) - 0.5) * 0.022;
    col = mix(col, uIvory, uDim);

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

export function createPanelMaterial({ seed = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uLoaded: { value: 0 },
      uVis: { value: 1 },
      uSel: { value: 0 },
      uDim: { value: 0 },
      uTime: { value: 0 },
      uFlutter: { value: 0.01 },
      uSeed: { value: seed },
      uRadius: { value: PANEL.radius },
      uSize: { value: new THREE.Vector2(PANEL.w, PANEL.h) },
      uLightDir: { value: new THREE.Vector3(0.4, 0.7, 0.9).normalize() },
      uPaper: { value: new THREE.Color('#F3E8D2') },
      uIvory: { value: new THREE.Color('#FAF7F0') },
      uGold: { value: new THREE.Color('#C8A96A') },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.DoubleSide,
    transparent: true,
  });
}
