import * as THREE from 'three';

// Bidang gambar manekin: 800 x 1240 px, latar transparan.
export const PANEL = { w: 1.6, h: 2.48 };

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
    // Hanya kain yang berayun: leher, tiang tengah, dan dudukan manekin diam.
    float side = smoothstep(0.03, 0.3, abs(uv.x - 0.5));
    float hang = pow(1.0 - uv.y, 1.3) * smoothstep(0.03, 0.12, uv.y) * mix(0.35, 1.0, side);
    float ph1 = uv.y * 7.0 - uTime * 1.7 + uSeed * 6.2831 + uv.x * 2.2;
    float ph2 = uv.y * 13.0 + uTime * 2.4 + uSeed * 3.1 - uv.x * 1.3;
    float w = sin(ph1) * 0.6 + sin(ph2) * 0.25;
    float dw = cos(ph1) * 4.2 + cos(ph2) * 3.25;
    p += normal * w * hang * uFlutter;
    p.x += sin(uTime * 1.1 + uSeed * 6.2831 + uv.y * 3.0) * hang * side * uFlutter * 0.7;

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
  uniform float uDim;
  uniform vec3 uLightDir;
  uniform vec3 uIvory;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vPosW;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float alpha = tex.a * uVis * uLoaded;
    if (alpha < 0.012) discard;

    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    vec3 V = normalize(cameraPosition - vPosW);
    vec3 L = normalize(uLightDir);
    float ndl = max(dot(n, L), 0.0);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(n, H), 0.0), 48.0);

    vec3 col = tex.rgb * (0.88 + 0.17 * ndl);
    col += tex.rgb * spec * 0.16 * vec3(1.0, 0.95, 0.86);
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
      uDim: { value: 0 },
      uTime: { value: 0 },
      uFlutter: { value: 0.01 },
      uSeed: { value: seed },
      uSize: { value: new THREE.Vector2(PANEL.w, PANEL.h) },
      uLightDir: { value: new THREE.Vector3(0.4, 0.7, 0.9).normalize() },
      uIvory: { value: new THREE.Color('#FAF7F0') },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
}
