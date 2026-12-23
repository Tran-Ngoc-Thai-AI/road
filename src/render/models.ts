import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODEL, models } from './assets';
import type { AttackType, HazardType, VehicleType } from '../data';

// Mô hình dựng từ khối đơn giản, màu nằm ở từng đỉnh. Mũi xe hướng về -Z, gốc ở mặt đất.

type V3 = [number, number, number];

export function paint(g: THREE.BufferGeometry, color: number) {
  const c = new THREE.Color(color), n = g.getAttribute('position').count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

function part(g: THREE.BufferGeometry, at: V3, color: number, rot: V3 = [0, 0, 0]) {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  out.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  return paint(out, color);
}
export const box = (size: V3, at: V3, color: number, rot?: V3) => part(new THREE.BoxGeometry(...size), at, color, rot);
export const cyl = (rTop: number, rBottom: number, h: number, at: V3, color: number, rot?: V3, sides = 8) => part(new THREE.CylinderGeometry(rTop, rBottom, h, sides), at, color, rot);
const ball = (r: number, at: V3, color: number) => part(new THREE.IcosahedronGeometry(r, 1), at, color);
export const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts);

const wheel = (r: number, w: number, x: number, z: number) => cyl(r, r, w, [x, r, z], 0x1b1b1d, [0, 0, Math.PI / 2], 10);
const WHITE = 0xffffff, SKIN = 0xc98f62, DARK = 0x26262b, METAL = 0x9a9da3, GLASS = 0x2b3b48;

/** Xe máy không người lái. body là màu dàn áo. */
export function bikeParts(body: number) {
  return [
    wheel(0.31, 0.12, 0, -0.68), wheel(0.31, 0.12, 0, 0.62),
    box([0.24, 0.3, 0.95], [0, 0.52, 0.05], METAL),
    box([0.3, 0.22, 0.75], [0, 0.72, 0.38], body, [0.12, 0, 0]),
    box([0.34, 0.5, 0.14], [0, 0.72, -0.4], body, [-0.3, 0, 0]),
    box([0.26, 0.09, 0.8], [0, 0.84, 0.28], DARK),
    box([0.08, 0.6, 0.08], [0, 0.72, -0.56], METAL, [-0.3, 0, 0]),
    box([0.72, 0.06, 0.06], [0, 1.03, -0.45], DARK),
    box([0.24, 0.2, 0.16], [0, 0.98, -0.56], body),
    box([0.16, 0.12, 0.04], [0, 0.98, -0.65], 0xfff3c0),
    box([0.2, 0.08, 0.05], [0, 0.76, 0.78], 0xe02020),
    cyl(0.06, 0.05, 0.6, [0.19, 0.38, 0.55], METAL, [Math.PI / 2, 0, 0]),
  ];
}

const torsoParts = (shirt: number, helmet: number, conical = false) => [
  box([0.42, 0.56, 0.28], [0, 1.2, 0.12], shirt, [-0.22, 0, 0]),
  ball(0.17, [0, 1.62, 0.02], SKIN),
  ...(conical ? [part(new THREE.ConeGeometry(0.36, 0.24, 9), [0, 1.79, 0.02], 0xe8d59a)]
    : [ball(0.205, [0, 1.67, 0.04], helmet), box([0.26, 0.05, 0.14], [0, 1.65, -0.16], DARK)]),
];
const armParts = (side: number, shirt: number) => [
  box([0.12, 0.12, 0.62], [side * 0.27, 1.2, -0.16], shirt, [-0.38, 0, 0]),
  ball(0.075, [side * 0.29, 1.07, -0.44], SKIN),
];
const legParts = (side: number, pants: number) => [
  box([0.15, 0.17, 0.5], [side * 0.19, 0.86, -0.02], pants),
  box([0.14, 0.46, 0.15], [side * 0.21, 0.6, -0.24], pants),
  box([0.13, 0.09, 0.26], [side * 0.21, 0.36, -0.29], DARK),
];
const seated = (shirt: number, helmet: number, pants: number, conical = false) => [
  ...torsoParts(shirt, helmet, conical), ...armParts(-1, shirt), ...armParts(1, shirt), ...legParts(-1, pants), ...legParts(1, pants),
];

/** Mỗi loại xe gồm phần nhuộm màu theo từng chiếc và phần màu cố định. */
export function vehicleGeometry(type: VehicleType): { tinted: THREE.BufferGeometry; fixed: THREE.BufferGeometry } {
  const make = (tinted: THREE.BufferGeometry[], fixed: THREE.BufferGeometry[]) => ({ tinted: merge(tinted), fixed: merge(fixed) });
  switch (type) {
    case 'moto': return make([box([0.44, 0.58, 0.3], [0, 1.2, 0.12], WHITE, [-0.22, 0, 0])], [...bikeParts(0x7d8790), ...seated(0xd8d8d8, 0xe9e4d6, 0x39415a)]);
    case 'load': return make(
      [box([1.25, 0.7, 0.8], [0, 1.15, 0.75], WHITE), box([1.05, 0.6, 0.7], [0, 1.8, 0.78], 0xd9d9d9)],
      [...bikeParts(0x8a3030), ...seated(0x6d7f4f, 0, 0x4a4038, true), box([0.9, 0.5, 0.62], [0, 2.35, 0.8], 0xb98a55), box([1.3, 0.06, 0.1], [0, 1.5, 0.33], 0x2f6fd0)]);
    case 'bagac': return make(
      [box([1.35, 0.5, 1.5], [0, 0.85, -0.75], WHITE)],
      [wheel(0.36, 0.12, -0.62, -0.8), wheel(0.36, 0.12, 0.62, -0.8), wheel(0.36, 0.12, 0, 1.1),
        box([0.14, 0.14, 1.9], [0, 0.6, 0.5], METAL), box([0.3, 0.12, 0.45], [0, 0.95, 0.9], DARK),
        box([1.1, 0.4, 1.2], [0, 1.25, -0.75], 0x4f8d3a), box([0.7, 0.3, 0.8], [0.1, 1.55, -0.7], 0xd9a22f),
        ...seated(0x8c6d4a, 0, 0x33333a, true).map((g) => g.translate(0, 0.08, 0.72))]);
    case 'car': return make(
      [box([1.8, 0.62, 4.3], [0, 0.68, 0], WHITE), box([1.6, 0.14, 1.9], [0, 1.5, 0.25], WHITE)],
      [box([1.55, 0.5, 2.2], [0, 1.22, 0.25], GLASS), ...[-0.8, 0.8].flatMap((x) => [wheel(0.33, 0.22, x, -1.35), wheel(0.33, 0.22, x, 1.35)]),
        box([1.5, 0.14, 0.06], [0, 0.78, -2.16], 0xfff3c0), box([1.6, 0.14, 0.06], [0, 0.82, 2.16], 0xd01818), box([0.5, 0.18, 0.2], [0, 1.65, 0.2], 0xf5e663)]);
    case 'bus': return make(
      [box([2.4, 1.1, 9.4], [0, 0.95, 0], WHITE), box([2.4, 0.35, 9.4], [0, 2.75, 0], WHITE)],
      [box([2.34, 1.1, 9.2], [0, 2.05, 0], GLASS), ...[-1.05, 1.05].flatMap((x) => [wheel(0.48, 0.3, x, -3), wheel(0.48, 0.3, x, 3)]),
        box([2.42, 0.18, 9.42], [0, 1.2, 0], 0xf0ead8), box([1.5, 0.3, 0.06], [0, 2.75, -4.73], 0xffb21a),
        box([2, 0.2, 0.06], [0, 0.8, 4.73], 0xd01818), box([2, 0.2, 0.06], [0, 0.7, -4.73], 0xfff3c0)]);
  }
}

export function hazardGeometry(type: HazardType): THREE.BufferGeometry {
  const umbrella = (color: number, y = 2.3, r = 1.3): THREE.BufferGeometry[] => [
    cyl(0.03, 0.03, y, [0, y / 2, 0], METAL), part(new THREE.ConeGeometry(r, 0.45, 8), [0, y + 0.1, 0], color)];
  const stool = (x: number, z: number, c: number) => box([0.3, 0.28, 0.3], [x, 0.14, z], c);
  switch (type) {
    case 'pothole': return merge([cyl(0.7, 0.7, 0.02, [0, 0.03, 0], 0x1d1c1b, undefined, 7), cyl(0.85, 0.85, 0.02, [0.05, 0.02, 0.03], 0x3b3936, undefined, 8)]);
    case 'barrier': return merge([
      ...[0, 1, 2, 3, 4].map((i) => box([0.5, 0.5, 0.12], [-1 + i * 0.5, 1, 1.4], i % 2 ? 0xffffff : 0xe03a1e)),
      box([2.4, 0.9, 2.6], [0, 0.45, -0.1], 0x8a7a63), box([0.12, 1.3, 0.12], [-1.1, 0.65, 1.4], METAL), box([0.12, 1.3, 0.12], [1.1, 0.65, 1.4], METAL),
      cyl(0.03, 0.25, 0.7, [0.7, 1.25, 0], 0xff7a1a), cyl(0.03, 0.25, 0.7, [-0.6, 1.25, -0.5], 0xff7a1a)]);
    case 'banhmi': return merge([
      box([0.9, 0.7, 1.7], [0, 0.75, 0], 0xe8b92e), box([0.8, 0.55, 1.5], [0, 1.35, 0], 0xbfd8de), box([0.92, 0.1, 1.75], [0, 1.68, 0], 0xc8342b),
      ...[-0.5, -0.17, 0.17, 0.5].map((z) => cyl(0.07, 0.07, 0.5, [0, 1.25, z], 0xd08a3c, [0, 0, Math.PI / 2], 6)),
      wheel(0.25, 0.08, -0.45, 0.5), wheel(0.25, 0.08, 0.45, 0.5), ...umbrella(0xd8412f, 2.4, 1.2)]);
    case 'cafe': return merge([
      box([0.6, 0.5, 0.6], [0, 0.25, 0], 0x2f6fd0), stool(-0.7, 0.2, 0xd8322a), stool(0.7, -0.2, 0xd8322a), stool(0, 0.9, 0x2f9a4a), stool(0.1, -0.9, 0xd8322a),
      cyl(0.05, 0.04, 0.16, [0.1, 0.58, 0.1], 0x4a2a16), ...umbrella(0x2f8a5a)]);
    case 'stall': return merge([
      box([1.6, 0.6, 2.2], [0, 0.4, 0], 0x7a5a3a),
      ...[[-0.5, -0.7, 0xd8412f], [0, -0.7, 0xe8902e], [0.5, -0.7, 0x6fae3a], [-0.5, 0, 0xf0c53a], [0, 0, 0x4f8d3a], [0.5, 0, 0xa03a7a], [-0.5, 0.7, 0x6fae3a], [0, 0.7, 0xd8412f], [0.5, 0.7, 0xf0c53a]]
        .map(([x, z, c]) => box([0.42, 0.26, 0.58], [x, 0.8, z], c)), ...umbrella(0x3a6fc4, 2.5, 1.6)]);
  }
}

export const beacon = (x: number, color: number) => new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.14).translate(x, 1.88, 0.82), new THREE.MeshBasicMaterial({ color }));

export const LIT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55 });

/** Màu theo thứ tự TINT trong tools/blender/lib.py: phần cố định, dàn áo xe, áo, mũ. */
type Tints = { body?: number; shirt?: number; helmet?: number };
/** Gộp các node thành một lưới và nhuộm màu; uv.y của đỉnh cho biết nó thuộc phần nào. */
function dress(names: string[], { body = 0xffffff, shirt = 0xffffff, helmet = 0xffffff }: Tints) {
  const g = merge(names.map((n) => models[n].geometry)), uv = g.getAttribute('uv'), col = g.getAttribute('color');
  const tint = [0xffffff, body, shirt, helmet].map((c) => new THREE.Color(c));
  for (let i = 0; i < col.count; i++) {
    const t = tint[Math.floor(uv.getY(i) * 4)];
    col.setXYZ(i, col.getX(i) * t.r, col.getY(i) * t.g, col.getZ(i) * t.b);
  }
  return g;
}

export type Frame = 'Cub' | 'So' | 'Con';
const WHEEL_R = 0.31;

/** Tay đua có khớp: xe, hai bánh, thân, hai tay, hai chân. */
export class RiderModel {
  readonly root = new THREE.Group();
  readonly bike = new THREE.Group();
  readonly body = new THREE.Group();
  readonly arms: THREE.Mesh[];
  readonly legs: THREE.Mesh[];
  private wheels: THREE.Mesh[];

  constructor(frame: Frame, tints: Tints, head: 'Helmet' | 'NonLa' = 'Helmet', pack = false, cop = false) {
    const mesh = (to: THREE.Group, names: string[]) => {
      const m = new THREE.Mesh(dress(names, tints), MODEL);
      m.position.copy(models[names[0]].position);
      to.add(m);
      return m;
    };
    mesh(this.bike, [`${frame}_Frame`, ...(cop ? ['Cop'] : [])]);
    this.wheels = [-0.68, 0.62].map((z) => {
      const m = mesh(this.bike, [`${frame}_Wheel`]);
      m.position.set(0, WHEEL_R, z);
      return m;
    });
    mesh(this.body, ['Torso', head, ...(pack ? ['Pack'] : [])]); // các node này chung một gốc ở hông
    this.arms = ['ArmL', 'ArmR'].map((n) => mesh(this.body, [n]));
    this.legs = ['LegL', 'LegR'].map((n) => mesh(this.body, [n]));
    this.root.add(this.bike, this.body);
  }

  /** s là quãng đường đã đi (m). */
  roll(s: number) {
    for (const w of this.wheels) w.rotation.x = -(s / WHEEL_R) % (Math.PI * 2);
  }

  /** t từ 0 đến 1 trong lúc ngã; dist là quãng văng. */
  poseFall(t: number, dist: number) {
    this.bike.rotation.set(0, Math.min(t * 6, 1) * 1.3, Math.min(t * 8, 1) * 1.45);
    this.bike.position.set(0, 0.1, 0);
    const b = this.body;
    if (t < 0.32) {
      const k = t / 0.32;
      b.position.set(0, Math.sin(k * Math.PI) * 2.2, -dist * k);
      b.rotation.set(-k * Math.PI * 3.5, 0, k * 2);
    } else if (t < 0.5) {
      b.position.set(0, 0.25, -dist);
      b.rotation.set(-Math.PI / 2, 0, 0);
    } else {
      const k = (t - 0.5) / 0.5, step = Math.sin(k * dist * 3);
      b.position.set(0, 0.12 + Math.abs(step) * 0.12, -dist * (1 - k));
      b.rotation.set(0.15, Math.PI, 0);
      this.legs.forEach((l, i) => l.rotation.set(-1.2 + (i ? step : -step) * 0.9, 0, 0));
      this.arms.forEach((a, i) => a.rotation.set((i ? step : -step) * 1.2 - 0.6, 0, 0));
    }
  }

  /** side -1 là trái; t là số giây từ lúc ra đòn. */
  poseAttack(type: AttackType, side: number, t: number) {
    const k = Math.sin(Math.min(1, t / 0.35) * Math.PI), i = side < 0 ? 0 : 1;
    if (type === 'punch') this.arms[i].rotation.set(0.35 * k, -side * 1.5 * k, 0);
    else this.legs[i].rotation.set(0.3 * k, -side * 1.35 * k, side * 0.5 * k);
    this.body.rotation.z += side * (type === 'punch' ? -0.15 : 0.25) * k;
  }

  poseRide(lean: number, bounce: number) {
    this.bike.position.set(0, 0, 0);
    this.bike.rotation.set(0, 0, 0);
    this.body.position.set(0, bounce, 0);
    this.body.rotation.set(0, 0, lean * 0.25);
    this.root.rotation.z = lean;
    for (const m of [...this.arms, ...this.legs]) m.rotation.set(0, 0, 0);
  }
}

/** Người đi bộ. vendor là gánh hàng rong. */
export function walkerGeometry(vendor: boolean): { tinted: THREE.BufferGeometry; fixed: THREE.BufferGeometry } {
  const fixed = [ball(0.15, [0, 1.55, 0], SKIN), box([0.14, 0.7, 0.16], [-0.1, 0.35, -0.08], 0x2a2c36), box([0.14, 0.7, 0.16], [0.1, 0.35, 0.08], 0x2a2c36)];
  if (vendor) fixed.push(
    part(new THREE.ConeGeometry(0.34, 0.22, 9), [0, 1.72, 0], 0xe8d59a), box([0.05, 0.05, 1.8], [0.2, 1.35, 0], 0x8a6a3c),
    ...[-0.85, 0.85].flatMap((z) => [cyl(0.32, 0.22, 0.22, [0.2, 0.42, z], 0xb98a4a), box([0.4, 0.16, 0.4], [0.2, 0.6, z], z < 0 ? 0xe8702e : 0x7fb53a), box([0.02, 0.8, 0.02], [0.2, 0.95, z], 0x8a6a3c)]));
  else fixed.push(ball(0.16, [0, 1.6, 0.02], 0x1c1a1a));
  return { tinted: box([0.38, 0.72, 0.24], [0, 1.04, 0], WHITE), fixed: merge(fixed) };
}
