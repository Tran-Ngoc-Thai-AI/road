import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Ảnh và model dùng chung cho mọi chặng, tải một lần lúc mở game. Nguồn từng file: docs/assets.md.

export const TEXTURES = ['road', 'road_n', 'walk', 'walk_n', 'wall', 'wall_n', 'grass', 'grass_n', 'wet', 'sky-morning', 'sky-rain'] as const;
export const textures = {} as Record<(typeof TEXTURES)[number], THREE.Texture>;

export const MODELS = ['riders', 'street', 'city'] as const;
/** Mọi node trong các file .glb, tra theo tên. Script dựng: tools/blender. */
export const models: Record<string, { geometry: THREE.BufferGeometry; position: THREE.Vector3 }> = {};

/** Ô chất liệu (uv.x) trong model: độ nhám, độ kim loại, màu tự sáng. Thứ tự khớp với FINISH trong tools/blender/lib.py. */
const FINISH: [number, number, number][] = [
  [0.9, 0, 0], [0.5, 0, 0], [0.22, 0.1, 0], [0.25, 1, 0], [0.85, 0, 0], [0.06, 0.3, 0], [0.2, 0, 0xffe2a0], [0.3, 0, 0xb00a04],
];
const lookup = (rgb: (f: (typeof FINISH)[number]) => number[]) => {
  const t = new THREE.DataTexture(new Uint8Array(FINISH.flatMap((f) => [...rgb(f), 255])), FINISH.length, 1);
  t.needsUpdate = true;
  return t;
};
const surface = lookup(([rough, metal]) => [0, rough * 255, metal * 255]);
/** Vật liệu chung của mọi model từ Blender. */
export const MODEL = new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 1, metalness: 1, roughnessMap: surface, metalnessMap: surface,
  emissive: 0xffffff, emissiveMap: lookup(([, , c]) => [c >> 16, (c >> 8) & 255, c & 255]),
});
// màu riêng của từng bản sao chỉ nhuộm phần được phép đổi màu (uv.y khác ô đầu)
MODEL.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', THREE.ShaderChunk.color_vertex.replace('instanceColor.rgb', '( uv.y > 0.25 ? instanceColor.rgb : vec3( 1.0 ) )'));
};

/** Không hiện trên hình, chỉ để model nhẹ đổ bóng thay cho model chi tiết. */
export const SHADOW_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

export function readModel(scene: THREE.Object3D) {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const geometry: THREE.BufferGeometry = o.geometry;
    // file lưu số nguyên cho nhẹ, đổi về số thực để còn gộp và xoay được
    for (const [name, a] of Object.entries(geometry.attributes)) {
      const v = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < v.length; i++) v[i] = a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize);
      geometry.setAttribute(name, new THREE.BufferAttribute(v, a.itemSize));
    }
    geometry.scale(o.scale.x, o.scale.y, o.scale.z);
    models[o.name] = { geometry, position: o.position };
  });
}

/** Bị từ chối (reject) nếu thiếu bất kỳ file nào. */
export async function loadAssets() {
  const base = `${import.meta.env.BASE_URL}assets/`, loader = new THREE.TextureLoader(), gltf = new GLTFLoader();
  await Promise.all([...MODELS.map(async (name) => readModel((await gltf.loadAsync(`${base}models/${name}.glb`)).scene)), ...TEXTURES.map(async (name) => {
    const t = textures[name] = await loader.loadAsync(`${base}textures/${name}.webp`);
    if (name.startsWith('sky')) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.mapping = THREE.EquirectangularReflectionMapping;
    } else {
      // ảnh xám nhân với màu đỉnh nên để nguyên giá trị, không đổi hệ màu
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
    }
  })]);
  textures.wet.repeat.setScalar(0.3);
}
