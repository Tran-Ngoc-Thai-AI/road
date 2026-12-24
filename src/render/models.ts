import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { AttackType, HazardType, VehicleType, WeaponType } from '../data';
import { MODEL, models, SHADOW_ONLY } from './assets';

// Ráp model Blender thành xe và người. Mũi xe hướng về -Z, gốc ở mặt đất.

/** Tên node, hoặc tên kèm chỗ dời so với vị trí gốc của node. Chỉ có tên thì giữ gốc ở khớp. */
export type Piece = string | [name: string, x: number, y: number, z: number];
/** Theo thứ tự TINT trong tools/blender/lib.py: phần cố định, dàn áo xe, áo, mũ. */
const SLOTS = ['fixed', 'body', 'shirt', 'helmet'] as const;
type Tints = Partial<Record<(typeof SLOTS)[number], number>>;

/** Gộp các node thành một lưới và nhuộm màu. Phần không có trong tints được để cho từng bản sao tự nhuộm (instanceColor). */
export function dress(pieces: Piece[], tints: Tints, far = false) {
  const g = mergeGeometries(pieces.map((p) => {
    const [name, ...at] = typeof p === 'string' ? [p] : p, m = models[far ? `${name}_far` : name], out = m.geometry.clone();
    return at.length ? out.translate(m.position.x + at[0]!, m.position.y + at[1]!, m.position.z + at[2]!) : out;
  }));
  const uv = g.getAttribute('uv'), col = g.getAttribute('color'), tint = SLOTS.map((k) => (tints[k] === undefined ? undefined : new THREE.Color(tints[k])));
  for (let i = 0; i < col.count; i++) {
    const t = tint[Math.floor(uv.getY(i) * SLOTS.length)];
    if (!t) continue;
    col.setXYZ(i, col.getX(i) * t.r, col.getY(i) * t.g, col.getZ(i) * t.b);
    uv.setY(i, 0);
  }
  return g;
}

export type Frame = 'Cub' | 'So' | 'Con';
type Head = 'Helmet' | 'NonLa';
const WEAPON_NODE: Record<WeaponType, string> = { dep: 'Dep', choi: 'Choi', chao: 'Chao' };
const WHEEL_R = 0.31, WHEEL_Z = [-0.68, 0.62];
export const bike = (frame: Frame): Piece[] => [[`${frame}_Frame`, 0, 0, 0], ...WHEEL_Z.map((z): Piece => [`${frame}_Wheel`, 0, WHEEL_R, z])];
const seated = (head: Head, pack = false, y = 0, z = 0): Piece[] =>
  ['Torso', head, ...(pack ? ['Pack'] : []), 'ArmL', 'ArmR', 'LegL', 'LegR'].map((n) => [n, 0, y, z]);

export function vehicleGeometry(type: VehicleType, far: boolean) {
  switch (type) {
    case 'moto': return dress([...bike('So'), ...seated('Helmet')], { body: 0x7d8790, helmet: 0xe9e4d6 }, far);
    case 'load': return dress([...bike('Cub'), ...seated('NonLa'), ['Load', 0, 0, 0]], { shirt: 0x6d7f4f }, far);
    case 'bagac': return dress([['Bagac', 0, 0, 0], ...seated('NonLa', false, 0.08, 0.72)], { shirt: 0x8c6d4a }, far);
    case 'car': return dress([['Car', 0, 0, 0]], {}, far);
    case 'bus': return dress([['Bus', 0, 0, 0]], {}, far);
  }
}

export function hazardGeometry(type: HazardType, far: boolean) {
  const seller = (x: number, z: number): Piece[] => [['WalkerB', x, 0, z], ['WalkLeg', x - 0.085, 0.79, z], ['WalkLeg', x + 0.085, 0.79, z]];
  return dress([[type, 0, 0, 0], ...(type === 'banhmi' ? seller(0.15, 0.85) : type === 'stall' ? seller(0.55, 1.05) : [])], { shirt: type === 'stall' ? 0xb0508a : 0x4f8fb8 }, far);
}

export const beacon = (x: number, color: number) => new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.14).translate(x, 1.88, 0.82), new THREE.MeshBasicMaterial({ color }));


/** Tay đua có khớp: xe, hai bánh, thân, hai tay, hai chân. */
export class RiderModel {
  readonly root = new THREE.Group();
  readonly bike = new THREE.Group();
  readonly body = new THREE.Group();
  readonly arms: THREE.Mesh[];
  readonly legs: THREE.Mesh[];
  private wheels: THREE.Mesh[];
  /** lưới hai tay: tay không, rồi tay cầm từng món (dựng khi cần). Gộp sẵn vào tay để không tốn thêm lệnh vẽ */
  private hands: Record<string, THREE.BufferGeometry> = {};
  /** cả người lẫn xe trong một lưới ít tam giác, chỉ hiện khi ở xa */
  private far: THREE.Mesh;
  /** đổ bóng thay cho người lái khi đang ngồi trên xe */
  private shade: THREE.Mesh;

  constructor(frame: Frame, private tints: Tints, head: Head = 'Helmet', pack = false, private cop = false) {
    const mesh = (to: THREE.Group, names: string[]) => {
      const m = new THREE.Mesh(dress(names, tints), MODEL);
      m.position.copy(models[names[0]].position);
      to.add(m);
      return m;
    };
    mesh(this.bike, [`${frame}_Frame`, ...(cop ? ['Cop'] : [])]);
    this.wheels = WHEEL_Z.map((z) => {
      const m = mesh(this.bike, [`${frame}_Wheel`]);
      m.position.set(0, WHEEL_R, z);
      return m;
    });
    mesh(this.body, ['Torso', head, ...(pack ? ['Pack'] : [])]); // các node này chung một gốc ở hông
    this.arms = ['ArmL', 'ArmR'].map((n) => mesh(this.body, [n]));
    this.arms.forEach((m, i) => { this.hands[i ? 'ArmR' : 'ArmL'] = m.geometry; });
    this.legs = ['LegL', 'LegR'].map((n) => mesh(this.body, [n]));
    this.far = new THREE.Mesh(dress([...bike(frame), ...seated(head, pack)], tints, true), MODEL);
    this.shade = new THREE.Mesh(this.far.geometry, SHADOW_ONLY);
    this.root.add(this.bike, this.body, this.far, this.shade);
    this.root.traverse((o) => { o.receiveShadow = o !== this.shade; });
  }

  /** Chọn lưới để vẽ. Lúc ngã thì từng phần tự đổ bóng, vì người và xe văng ra hai nơi. */
  setFar(on: boolean, down: boolean) {
    if (this.cop) on = false; // cần giữ đèn chớp
    this.far.visible = on;
    this.bike.visible = this.body.visible = !on;
    this.shade.visible = this.shade.castShadow = !on && !down;
    for (const m of [...this.bike.children, ...this.body.children]) m.castShadow = down;
  }

  /** Tay bên side cầm món weapon, tay kia để trống. */
  hold(weapon: WeaponType | undefined, side: number) {
    this.arms.forEach((arm, i) => {
      const name = i ? 'ArmR' : 'ArmL', held = weapon && (side < 0 ? 0 : 1) === i ? weapon : undefined;
      // chỗ nắm tay so với khớp vai, theo tools/blender/riders.py
      arm.geometry = this.hands[name + (held ?? '')] ??= dress(held ? [name, [WEAPON_NODE[held], i ? 0.104 : -0.104, -0.292, -0.47]] : [name], this.tints);
    });
  }
  /** Hủy các lưới tay, gồm cả lưới đang không hiện. */
  dispose() { Object.values(this.hands).forEach((g) => g.dispose()); }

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

  /** Giơ vũ khí qua đầu, k từ 0 đến 1. */
  poseWindup(side: number, k: number) {
    const up = Math.min(1, k * 3);
    this.arms[side < 0 ? 0 : 1].rotation.set(1.7 * up, -side * 0.35 * up, side * 0.2 * up);
    this.body.rotation.z -= side * 0.12 * up;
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
