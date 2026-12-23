import * as THREE from 'three';

// Ảnh dùng chung cho mọi chặng, tải một lần lúc mở game. Nguồn từng file: docs/assets.md.

export const TEXTURES = ['road', 'road_n', 'walk', 'walk_n', 'wall', 'wall_n', 'wet', 'sky-morning', 'sky-rain'] as const;
export const textures = {} as Record<(typeof TEXTURES)[number], THREE.Texture>;

/** Bị từ chối (reject) nếu thiếu bất kỳ file nào. */
export async function loadAssets() {
  const base = `${import.meta.env.BASE_URL}assets/`, loader = new THREE.TextureLoader();
  await Promise.all(TEXTURES.map(async (name) => {
    const t = textures[name] = await loader.loadAsync(`${base}textures/${name}.webp`);
    if (name.startsWith('sky')) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.mapping = THREE.EquirectangularReflectionMapping;
    } else {
      // ảnh xám nhân với màu đỉnh nên để nguyên giá trị, không đổi hệ màu
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
    }
  }));
  textures.wet.repeat.setScalar(0.3);
}
