// Pemuat model 3D (.glb) per seri — siap pakai, nonaktif secara default.
//
// Cara mengaktifkan:
//   1. Taruh file di public/assets/models/<id-seri>.glb (mis. almira.glb, kirana.glb, ...).
//   2. Ubah `enableGlbModels` menjadi true.
// Model otomatis diskalakan setinggi panel, diletakkan di grup animasi yang sama dengan panel
// foto (grup `anim` tiap slot), sehingga ikut diputar cincin, fokus, dan tilt GSAP ScrollTrigger.
// Selama flag = false, tidak ada request jaringan sama sekali (GLTFLoader bahkan tidak di-import).
import * as THREE from 'three';

export const MODEL_CONFIG = {
  enableGlbModels: false,
  basePath: '/assets/models/',
  // id seri -> nama file. Seri tanpa entri tetap memakai panel foto.
  files: {
    almira: 'almira.glb',
    kirana: 'kirana.glb',
    amara: 'amara.glb',
    rosalyn: 'rosalyn.glb',
    'naura-heritage': 'naura-heritage.glb',
    tanaya: 'tanaya.glb',
    adelia: 'adelia.glb',
  },
  targetHeight: 2.3, // unit dunia; panel foto setinggi 2.43
  hidePanelWhenLoaded: true,
  castShadow: true,
};

/**
 * @param {Array<{id:string, anim:import('three').Object3D, panel:import('three').Mesh}>} slots
 * @param {typeof MODEL_CONFIG} [config]
 * @returns {Promise<Array<{id:string, model:import('three').Object3D}>>}
 */
export async function attachSeriesModels(slots, config = MODEL_CONFIG) {
  if (!config.enableGlbModels) return [];

  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const loaded = [];

  await Promise.all(
    slots.map(async (slot) => {
      const file = config.files[slot.id];
      if (!file) return;
      try {
        const gltf = await loader.loadAsync(config.basePath + file);
        const model = gltf.scene;
        // Normalisasi: tinggi = targetHeight, titik tengah di pusat panel.
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const s = config.targetHeight / Math.max(size.y, 1e-6);
        model.scale.setScalar(s);
        model.position.sub(center.multiplyScalar(s));
        model.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = config.castShadow;
            o.receiveShadow = true;
          }
        });
        const holder = new THREE.Group();
        holder.name = `glb-${slot.id}`;
        holder.add(model);
        slot.anim.add(holder);
        if (config.hidePanelWhenLoaded) slot.panel.visible = false;
        slot.model = holder;
        loaded.push({ id: slot.id, model: holder });
      } catch (err) {
        console.warn(`[modelLoader] ${file} gagal dimuat, panel foto tetap dipakai.`, err);
      }
    }),
  );
  return loaded;
}
