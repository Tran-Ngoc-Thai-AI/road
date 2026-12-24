import { expect, test } from 'vitest';
import doc from '../docs/assets.md?raw';
import { Box3, type BufferGeometry, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HAZARDS, type HazardType, VEHICLES, type VehicleType } from '../src/data';
import { hazardGeometry, vehicleGeometry } from '../src/render/models';
import { MODELS, models, readModel, TEXTURES } from '../src/render/assets';

const files = Object.keys(import.meta.glob('../public/assets/**/*')).map((f) => f.replace('../public/assets/', ''));

test('mọi file tài sản đều ghi rõ nguồn', () => {
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((f) => !doc.includes(`\`${f}\``))).toEqual([]);
});
test('đủ texture mà game cần', () => {
  expect(TEXTURES.filter((t) => !files.includes(`textures/${t}.webp`))).toEqual([]);
});

const glb = import.meta.glob<string>('../public/assets/models/*.glb', { query: '?inline', import: 'default', eager: true });
const load = async (name: string) => {
  const bytes = Uint8Array.from(atob(glb[`../public/assets/models/${name}.glb`].split(',')[1]), (c) => c.charCodeAt(0));
  readModel((await new GLTFLoader().parseAsync(bytes.buffer, '')).scene);
};
/** Khung bao của các node khi ráp vào chỗ. */
const bounds = (...names: string[]) => names.reduce((b, n) => {
  models[n].geometry.computeBoundingBox();
  return b.union(models[n].geometry.boundingBox!.clone().translate(models[n].position));
}, new Box3());
const tris = (...names: string[]) => names.reduce((n, k) => n + models[k].geometry.index!.count / 3, 0);

test('đủ file model', () => {
  expect(MODELS.filter((m) => !files.includes(`models/${m}.glb`))).toEqual([]);
});
test('xe máy và tay đua đủ node, đúng cỡ, không quá nặng', async () => {
  await load('riders');
  const rider = ['Torso', 'Helmet', 'Pack', 'ArmL', 'ArmR', 'LegL', 'LegR'];
  for (const k of ['Cub', 'So', 'Con']) {
    const b = bounds(`${k}_Frame`), w = bounds(`${k}_Wheel`);
    expect(b.min.y, k).toBeGreaterThan(0.1);
    expect(b.max.z - b.min.z, k).toBeGreaterThan(1.6);
    expect(Math.max(b.max.z, 0.93) - Math.min(b.min.z, -0.99), k).toBeLessThan(2.1);
    expect(w.max.y, k).toBeCloseTo(0.31, 2);
    expect(tris(`${k}_Frame`, `${k}_Wheel`, `${k}_Wheel`, ...rider), k).toBeLessThan(18_000);
  }
  expect(bounds(...rider).max.y).toBeCloseTo(1.86, 1);
  // khớp vai và hông đối xứng hai bên
  for (const n of ['Arm', 'Leg']) expect(models[`${n}L`].position.x).toBeCloseTo(-models[`${n}R`].position.x);
  expect(models.NonLa && models.Cop).toBeTruthy();
  for (const n of ['Dep', 'Choi', 'Chao']) expect(tris(n), n).toBeLessThanOrEqual(600);
  // balô màu tối: màu đỉnh phải được xuất đúng, không phải kênh trắng mặc định của Blender
  expect(Math.max(...models.Pack.geometry.getAttribute('color').array.slice(0, 300))).toBeLessThan(0.2);
});

test('xe cộ và vật cản có cỡ khớp với vùng va chạm trong luật chơi', async () => {
  await load('riders');
  await load('street');
  // chỉ đo phần thấp: gương, dù và mái che ở trên đầu không tính va chạm
  const size = (g: BufferGeometry, name: string) => {
    const b = new Box3(), p = g.getAttribute('position'), v = new Vector3();
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.15) b.expandByPoint(v.fromBufferAttribute(p, i));
    expect(b.min.y, `${name} chìm dưới đất`).toBeGreaterThan(-0.02);
    return b.getSize(new Vector3());
  };
  for (const far of [false, true]) {
    for (const [type, d] of Object.entries(VEHICLES)) {
      const s = size(vehicleGeometry(type as VehicleType, far), `${type} ${far}`);
      expect(Math.abs(s.x / d.wid - 1), `${type} rộng ${s.x}`).toBeLessThan(0.1);
      expect(Math.abs(s.z / d.len - 1), `${type} dài ${s.z}`).toBeLessThan(0.1);
    }
    for (const [type, d] of Object.entries(HAZARDS)) {
      const s = size(hazardGeometry(type as HazardType, far), `${type} ${far}`);
      expect(Math.abs(s.x / d.wid - 1), `${type} rộng ${s.x}`).toBeLessThan(0.1);
      expect(Math.abs(s.z / d.len - 1), `${type} dài ${s.z}`).toBeLessThan(0.1);
    }
  }
});
test('cây cối nhẹ và có hướng sáng tỏa ra ngoài', async () => {
  await load('city');
  for (const [k, near, far] of [['TreeTall', 5000, 700], ['TreeWide', 6500, 900], ['TreeFlame', 6500, 900], ['Bush', 1000, 120], ['BushRed', 1000, 120], ['Hedge', 1000, 30], ['Tuft', 40, 12]] as const) {
    expect(tris(k), k).toBeLessThanOrEqual(near);
    expect(tris(`${k}_far`), `${k} ở xa`).toBeLessThanOrEqual(far);
  }
  // lá quay đủ mọi phía nhưng ánh sáng phải theo cả tán: đỉnh tán có hướng sáng lên trên
  const { geometry: g } = models.TreeWide, y = g.getAttribute('position'), n = g.getAttribute('normal');
  const top = Array.from({ length: y.count }, (_, i) => i).filter((i) => y.getY(i) > 5.7);
  expect(top.reduce((s, i) => s + n.getY(i), 0) / top.length).toBeGreaterThan(0.6);
});
test('model ở xa nhẹ hơn nhiều so với ở gần', async () => {
  await load('riders');
  await load('street');
  const n = (g: BufferGeometry) => g.index!.count / 3;
  for (const type of Object.keys(VEHICLES) as VehicleType[]) {
    expect(n(vehicleGeometry(type, false)), type).toBeLessThan(18_000);
    expect(n(vehicleGeometry(type, true)), type).toBeLessThan(4_500);
  }
});
