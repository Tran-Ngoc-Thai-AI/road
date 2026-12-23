import { expect, test } from 'vitest';
import doc from '../docs/assets.md?raw';
import { Box3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
  // balô màu tối: màu đỉnh phải được xuất đúng, không phải kênh trắng mặc định của Blender
  expect(Math.max(...models.Pack.geometry.getAttribute('color').array.slice(0, 300))).toBeLessThan(0.2);
});
