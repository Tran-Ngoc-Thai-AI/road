import * as THREE from 'three';
import { SIDEWALK, START_S } from '../data';
import type { RaceState } from '../sim/race';
import { makeRng } from '../sim/rng';
import { MODEL } from './assets';
import { dress } from './models';

/** chiều cao hông (m) và số người tối đa ở mỗi mức chi tiết */
const HIP = 0.79, MAX = 60;
const CLOTHES = [0xe35d9a, 0xf0ead8, 0x59b8c4, 0xf2c230, 0x8a4fb0, 0xd8322a, 0x6fae3a].map((c) => new THREE.Color(c));

type Walker = { s: number; side: number; phase: number; crossing: boolean; kind: number; tint: THREE.Color; dodge: number; dir: number };

/**
 * Người đi bộ chỉ để trang trí: luôn nhảy tránh kịp nên không tham gia mô phỏng.
 */
export class Walkers {
  readonly group = new THREE.Group();
  private list: Walker[] = [];
  /** [gần, xa]; mỗi mức gồm nam, nữ, gánh hàng rong và cuối cùng là chân */
  private levels: THREE.InstancedMesh[][];
  private o = new THREE.Object3D();
  private leg = new THREE.Object3D();
  private m = new THREE.Matrix4();

  constructor(private st: RaceState, private near: number) {
    const rng = makeRng(4242), { track } = st;
    for (let s = START_S; s < track.total - 20; s += 6 + rng() * 12) {
      if (track.segmentAt(s).zone === 'bridge') continue;
      this.list.push({ s, side: rng() < 0.5 ? -1 : 1, phase: rng() * 100, crossing: rng() < 0.07, kind: rng() < 0.2 ? 2 : Math.floor(rng() * 2), tint: CLOTHES[Math.floor(rng() * CLOTHES.length)], dodge: 0, dir: 0 });
    }
    const mesh = (names: string[], far: boolean) => {
      const im = new THREE.InstancedMesh(dress(names.map((n) => [n, 0, 0, 0]), {}, far), MODEL, MAX * 2);
      im.frustumCulled = false;
      im.castShadow = !far; // người ít tam giác nên tự đổ bóng
      im.receiveShadow = true;
      this.group.add(im);
      return im;
    };
    this.levels = [false, true].map((far) => [['WalkerA'], ['WalkerB'], ['WalkerB', 'Yoke'], ['WalkLeg']].map((names) => mesh(names, far)));
  }

  update() {
    const { track, player: p, time } = this.st, w = track.halfWidth;
    for (const m of this.levels.flat()) m.count = 0;
    for (const k of this.list) {
      const rel = k.s - p.s;
      if (rel < -15 || rel > 260) continue;
      const level = this.levels[rel < this.near ? 0 : 1], m = level[k.kind], legs = level[3];
      if (legs.count >= MAX * 2) continue;
      const t = time * 0.9 + k.phase;
      // đi qua lại trên vỉa hè, hoặc băng qua đường
      const span = w + 1.2, tri = Math.abs(((t * 1.1) % (4 * span)) - 2 * span) - span;
      let x = k.crossing ? tri : k.side * (w + 0.9 + (k.phase % 1) * 0.8), s = k.crossing ? k.s : k.s + Math.sin(t * 0.2) * 6;
      const danger = rel > -2 && rel < 6 + p.v * 0.7 && Math.abs(x - p.x) < 2.2;
      if (danger && !k.dir) k.dir = Math.sign(x - p.x) || 1;
      k.dodge += ((k.dir ? 1 : 0) - k.dodge) * 0.14;
      if (rel < -8) k.dir = 0;
      x = THREE.MathUtils.clamp(x + k.dir * k.dodge * 2.8, -w - SIDEWALK + 0.4, w + SIDEWALK - 0.4);
      const q = track.world(s, x), curb = Math.abs(x) > w ? 0.12 : 0;
      this.o.position.set(q.x, q.y + curb + Math.abs(Math.sin(t * 6)) * 0.05 + Math.sin(k.dodge * Math.PI) * 0.8, q.z);
      const along = Math.cos(t * 0.2) > 0 ? 0 : Math.PI;
      this.o.rotation.set(0, -q.heading + (k.crossing ? Math.PI / 2 : along), k.dir * Math.sin(k.dodge * Math.PI) * 0.6);
      this.o.updateMatrix();
      m.setColorAt(m.count, k.tint);
      m.setMatrixAt(m.count++, this.o.matrix);
      for (const side of [-1, 1]) {
        this.leg.position.set(side * 0.085, HIP, 0);
        this.leg.rotation.x = side * Math.sin(t * 6) * (0.5 + k.dodge * 0.5);
        this.leg.updateMatrix();
        legs.setMatrixAt(legs.count++, this.m.multiplyMatrices(this.o.matrix, this.leg.matrix));
      }
    }
    for (const m of this.levels.flat()) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
