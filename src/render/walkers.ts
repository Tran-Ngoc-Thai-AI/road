import * as THREE from 'three';
import { SIDEWALK, START_S } from '../data';
import type { RaceState } from '../sim/race';
import { makeRng } from '../sim/rng';
import { LIT, walkerGeometry } from './models';

const CLOTHES = [0xe35d9a, 0xf0ead8, 0x59b8c4, 0xf2c230, 0x8a4fb0, 0xd8322a, 0x6fae3a].map((c) => new THREE.Color(c));

type Walker = { s: number; side: number; phase: number; crossing: boolean; vendor: boolean; tint: THREE.Color; dodge: number; dir: number };

/**
 * Người đi bộ chỉ để trang trí: luôn nhảy tránh kịp nên không tham gia mô phỏng.
 */
export class Walkers {
  readonly group = new THREE.Group();
  private list: Walker[] = [];
  private meshes: { tinted: THREE.InstancedMesh; fixed: THREE.InstancedMesh }[];
  private o = new THREE.Object3D();

  constructor(private st: RaceState) {
    const rng = makeRng(4242), { track } = st;
    for (let s = START_S; s < track.total - 20; s += 6 + rng() * 12) {
      if (track.segmentAt(s).zone === 'bridge') continue;
      this.list.push({ s, side: rng() < 0.5 ? -1 : 1, phase: rng() * 100, crossing: rng() < 0.07, vendor: rng() < 0.2, tint: CLOTHES[Math.floor(rng() * CLOTHES.length)], dodge: 0, dir: 0 });
    }
    this.meshes = [false, true].map((vendor) => {
      const g = walkerGeometry(vendor);
      const mesh = (geo: THREE.BufferGeometry) => {
        const im = new THREE.InstancedMesh(geo, LIT, 60);
        im.frustumCulled = false;
        im.castShadow = im.receiveShadow = true;
        this.group.add(im);
        return im;
      };
      return { tinted: mesh(g.tinted), fixed: mesh(g.fixed) };
    });
  }

  update() {
    const { track, player: p, time } = this.st, w = track.halfWidth;
    for (const m of this.meshes) m.tinted.count = m.fixed.count = 0;
    for (const k of this.list) {
      const rel = k.s - p.s;
      if (rel < -15 || rel > 260) continue;
      const m = this.meshes[k.vendor ? 1 : 0], i = m.fixed.count;
      if (i >= 60) continue;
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
      m.fixed.setMatrixAt(i, this.o.matrix);
      m.tinted.setMatrixAt(i, this.o.matrix);
      m.tinted.setColorAt(i, k.tint);
      m.tinted.count = m.fixed.count = i + 1;
    }
    for (const m of this.meshes) {
      m.fixed.instanceMatrix.needsUpdate = m.tinted.instanceMatrix.needsUpdate = true;
      if (m.tinted.instanceColor) m.tinted.instanceColor.needsUpdate = true;
    }
  }
}
