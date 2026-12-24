import * as THREE from 'three';
import { FALL_TIME } from '../data';
import type { RaceEvent, RaceState } from '../sim/race';

type Burst = { at: THREE.Vector3; spread: number; vel: THREE.Vector3; jitter: number; life: number; color: [number, number, number]; alpha: number };

/** Bể hạt cố định: đầy thì hạt mới thay hạt cũ nhất, nên không bao giờ vượt quá max. */
export class Particles {
  readonly points: THREE.Points;
  private pos: THREE.BufferAttribute;
  private col: THREE.BufferAttribute;
  private vel: Float32Array;
  private left: Float32Array;
  private fade: Float32Array;
  private next = 0;

  constructor(readonly max: number, size: number, private gravity: number, additive: boolean, map: THREE.Texture | null = null) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 3), 3);
    this.col = new THREE.BufferAttribute(new Float32Array(max * 4), 4);
    this.vel = new Float32Array(max * 3);
    this.left = new Float32Array(max);
    this.fade = new Float32Array(max);
    g.setAttribute('position', this.pos);
    g.setAttribute('color', this.col);
    this.points = new THREE.Points(g, new THREE.PointsMaterial({
      size, map, vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    this.points.frustumCulled = false;
  }

  get live() { return this.left.reduce((n, t) => n + (t > 0 ? 1 : 0), 0); }

  emit(count: number, b: Burst) {
    const r = (k: number) => (Math.random() - 0.5) * 2 * k;
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (i + 1) % this.max;
      this.pos.setXYZ(i, b.at.x + r(b.spread), b.at.y + Math.random() * b.spread, b.at.z + r(b.spread));
      this.vel.set([b.vel.x + r(b.jitter), b.vel.y + Math.random() * b.jitter, b.vel.z + r(b.jitter)], i * 3);
      this.col.setXYZW(i, ...b.color, b.alpha);
      this.left[i] = b.life * (0.6 + Math.random() * 0.4);
      this.fade[i] = b.alpha / this.left[i];
    }
  }

  step(dt: number) {
    for (let i = 0; i < this.max; i++) {
      if (this.left[i] <= 0) continue;
      this.left[i] -= dt;
      this.vel[i * 3 + 1] -= this.gravity * dt;
      const v = i * 3;
      this.pos.setXYZ(i, this.pos.getX(i) + this.vel[v] * dt, this.pos.getY(i) + this.vel[v + 1] * dt, this.pos.getZ(i) + this.vel[v + 2] * dt);
      this.col.setW(i, Math.max(0, this.left[i] * this.fade[i]));
    }
    this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}

/** Bụi, tia lửa, khói xả và nước bắn quanh người chơi. */
export class Effects {
  readonly group = new THREE.Group();
  private soft: Particles;
  private sparks: Particles;
  private time: number;
  private at = new THREE.Vector3();
  private vel = new THREE.Vector3();

  constructor(private st: RaceState, map: THREE.Texture) {
    this.time = st.time;
    this.soft = new Particles(320, 0.6, -0.3, false, map);
    this.sparks = new Particles(160, 0.09, 9, true);
    this.group.add(this.soft.points, this.sparks.points);
  }

  /** Chỗ vừa trúng đòn: chảo tóe lửa, chổi văng cọng, dép và tay không tóe bụi sáng. */
  hit({ rider: r, by, weapon }: RaceEvent) {
    const side = Math.sign((by?.x ?? r.x) - r.x), p = this.st.track.world(r.s - 0.1, r.x + side * 0.25), v = r.v * 0.8;
    this.at.set(p.x, p.y + 1.3, p.z);
    this.vel.set(Math.sin(p.heading) * v, 1.2, -Math.cos(p.heading) * v);
    const color: [number, number, number] = weapon === 'chao' ? [4, 2.4, 0.8] : weapon === 'choi' ? [0.75, 0.5, 0.22] : weapon === 'dep' ? [2.6, 1.7, 0.3] : [2.2, 2.2, 2];
    this.sparks.emit(weapon === 'chao' ? 60 : 32, { at: this.at, spread: 0.12, vel: this.vel, jitter: 4, life: 0.45, color, alpha: 1 });
    this.soft.emit(6, { at: this.at, spread: 0.1, vel: this.vel, jitter: 1.2, life: 0.25, color: [1, 0.95, 0.8], alpha: 0.35 });
  }

  update() {
    const { st } = this, dt = Math.min(0.1, st.time - this.time), wet = st.def.time === 'rain';
    this.time = st.time;
    if (dt <= 0) return;
    const many = (perSecond: number) => Math.floor(perSecond * dt + Math.random());
    const riders = [st.player, ...st.rivals, ...st.cops.filter((c) => c.phase !== 'wait').map((c) => c.rider)];
    for (const r of riders) {
      const rel = r.s - st.player.s;
      if (rel < -6 || rel > 70) continue;
      const back = st.track.world(r.s - 0.8, r.x + 0.15), dx = Math.sin(back.heading), dz = -Math.cos(back.heading);
      const drift = (k: number, up: number) => this.vel.set(dx * r.v * k, up, dz * r.v * k);
      if (r.down > FALL_TIME - 0.6) {
        this.at.set(back.x, back.y + 0.15, back.z);
        this.soft.emit(many(110), { at: this.at, spread: 0.6, vel: drift(0.4, 0.5), jitter: 1.4, life: 0.9, color: wet ? [0.6, 0.66, 0.7] : [0.62, 0.54, 0.43], alpha: 0.4 });
        this.sparks.emit(many(140), { at: this.at, spread: 0.25, vel: drift(0.6, 1), jitter: 3.5, life: 0.5, color: [4, 1.9, 0.5], alpha: 1 });
      } else if (r.down === 0 && r.v > 1) {
        this.at.set(back.x, back.y + 0.3, back.z);
        if (wet && r.v > 8) this.soft.emit(many(55), { at: this.at.setY(back.y + 0.1), spread: 0.16, vel: drift(0.55, 1), jitter: 0.8, life: 0.4, color: [0.75, 0.82, 0.88], alpha: 0.12 });
        else if (!r.boosting) this.soft.emit(many(7), { at: this.at, spread: 0.05, vel: drift(0.6, 0.3), jitter: 0.25, life: 0.5, color: [0.45, 0.45, 0.47], alpha: 0.13 });
        // lửa ống xả khi Vọt, trôi gần bằng xe để nằm sát đuôi
        if (r.boosting) {
          this.at.set(back.x, back.y + 0.42, back.z);
          this.sparks.emit(many(170), { at: this.at, spread: 0.05, vel: drift(0.88, 0.1), jitter: 0.7, life: 0.22, color: [4, 1.6, 0.35], alpha: 1 });
          this.soft.emit(many(50), { at: this.at, spread: 0.03, vel: drift(0.9, 0.1), jitter: 0.3, life: 0.16, color: [1, 0.5, 0.12], alpha: 0.55 });
        }
      }
    }
    if (wet) for (const v of st.vehicles) {
      const rel = v.s - st.player.s;
      if (rel < -6 || rel > 50) continue;
      const back = st.track.world(v.s - Math.sign(v.cruise) * 1.2, v.x);
      this.soft.emit(many(12), { at: this.at.set(back.x, back.y + 0.1, back.z), spread: 0.5, vel: this.vel.set(0, 0.9, 0), jitter: 0.6, life: 0.45, color: [0.75, 0.82, 0.88], alpha: 0.14 });
    }
    this.soft.step(dt);
    this.sparks.step(dt);
  }
}
