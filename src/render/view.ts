import * as THREE from 'three';
import { FALL_TIME, type HazardType, HAZARDS, KMH, RIVALS, SIDEWALK, VEHICLES, type VehicleType } from '../data';
import type { RaceState, Rider } from '../sim/race';
import { hazardGeometry, LIT, RiderModel, vehicleGeometry } from './models';

const lerp = THREE.MathUtils.lerp;
const TINTS = [0xd8322a, 0x2f6fd0, 0xf0ead8, 0xf2c230, 0x3a9a58, 0xe87a2a, 0x8a4fb0, 0x59b8c4].map((c) => new THREE.Color(c));

type Fleet = { tinted: THREE.InstancedMesh; fixed: THREE.InstancedMesh };

/** Dựng cảnh cho một chặng và vẽ trạng thái mô phỏng. */
export class RaceView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(65, 1, 0.1, 900);
  private fleet = {} as Record<VehicleType, Fleet>;
  private hazardMeshes: THREE.InstancedMesh[] = [];
  private models: { rider: Rider; model: RiderModel }[] = [];
  private camX = 0;
  private shake = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private p = new THREE.Vector3();
  private one = new THREE.Vector3(1, 1, 1);

  constructor(private st: RaceState) {
    this.scene.background = new THREE.Color(0x9cc9e8);
    this.scene.fog = new THREE.Fog(0x9cc9e8, 80, 320);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x665544, 2));
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
    sun.position.set(-0.5, 1, 0.6);
    this.scene.add(sun, ribbon(st));

    for (const type of Object.keys(VEHICLES) as VehicleType[]) {
      const g = vehicleGeometry(type);
      const mesh = (geo: THREE.BufferGeometry) => {
        const im = new THREE.InstancedMesh(geo, LIT, st.def.traffic);
        im.frustumCulled = false; // xe luôn ở quanh người chơi
        im.count = 0;
        this.scene.add(im);
        return im;
      };
      this.fleet[type] = { tinted: mesh(g.tinted), fixed: mesh(g.fixed) };
    }
    for (const type of Object.keys(HAZARDS) as HazardType[]) {
      const im = new THREE.InstancedMesh(hazardGeometry(type), LIT, 60);
      im.frustumCulled = false;
      im.count = 0;
      im.userData.type = type;
      this.hazardMeshes.push(im);
      this.scene.add(im);
    }
    this.models.push({ rider: st.player, model: new RiderModel(st.player.bike.color, 0xf0ead8, 0xd8322a) });
    st.rivals.forEach((rider, i) => this.models.push({ rider, model: new RiderModel(RIVALS[i].helmet, RIVALS[i].shirt, RIVALS[i].helmet, i === 1) }));
    for (const { model } of this.models) this.scene.add(model.root);
  }

  private matrix(s: number, x: number, flip: boolean, y = 0) {
    const p = this.st.track.world(s, x);
    this.e.set(Math.atan(p.grade) * (flip ? -1 : 1), -p.heading + (flip ? Math.PI : 0), 0);
    return this.m.compose(this.p.set(p.x, p.y + y, p.z), this.q.setFromEuler(this.e), this.one);
  }

  private poseRider(model: RiderModel, r: Rider, alpha: number) {
    const rel = r.s - this.st.player.s;
    model.root.visible = rel > -20 && rel < 330;
    if (!model.root.visible) return;
    const s = lerp(r.ps, r.s, alpha), x = lerp(r.px, r.x, alpha), p = this.st.track.world(s, x);
    const curb = Math.abs(x) > this.st.track.halfWidth ? 0.12 : 0;
    model.root.position.set(p.x, p.y + curb, p.z);
    model.root.rotation.set(Math.atan(p.grade), -p.heading, 0, 'YXZ');
    if (r.down > 0) model.poseFall(1 - r.down / FALL_TIME, r.thrown);
    else {
      model.poseRide(THREE.MathUtils.clamp(-r.vx * 0.055 - p.curve * r.v * r.v * 0.02, -0.6, 0.6), Math.sin(this.st.time * 38) * 0.012 * Math.min(1, r.v / 10));
      if (r.kicked > 0) model.root.rotation.z += Math.sin(this.st.time * 45) * 0.25;
      if (r.attack) model.poseAttack(r.attack.type, r.attack.side, r.attack.t);
      // nhấp nháy khi đang được miễn va chạm
      model.root.visible = r.safe <= 0 || Math.floor(this.st.time * 12) % 2 === 0;
    }
  }

  update(alpha: number) {
    const { st, camera } = this, { track, player: r } = st;
    for (const f of Object.values(this.fleet)) f.tinted.count = f.fixed.count = 0;
    for (const v of st.vehicles) {
      const f = this.fleet[v.type], i = f.fixed.count++;
      f.tinted.count = f.fixed.count;
      const m = this.matrix(lerp(v.ps, v.s, alpha), lerp(v.px, v.x, alpha), v.cruise < 0);
      f.fixed.setMatrixAt(i, m);
      f.tinted.setMatrixAt(i, m);
      f.tinted.setColorAt(i, TINTS[Math.floor(v.tint * TINTS.length)]);
    }
    for (const f of Object.values(this.fleet)) {
      f.fixed.instanceMatrix.needsUpdate = f.tinted.instanceMatrix.needsUpdate = true;
      if (f.tinted.instanceColor) f.tinted.instanceColor.needsUpdate = true;
    }
    for (const im of this.hazardMeshes) {
      im.count = 0;
      for (const h of st.hazards) {
        if (h.type !== im.userData.type || h.s < r.s - 20 || h.s > r.s + 330 || im.count >= 60) continue;
        im.setMatrixAt(im.count++, this.matrix(h.s, h.x, false, Math.abs(h.x) > track.halfWidth ? 0.12 : 0));
      }
      im.instanceMatrix.needsUpdate = true;
    }
    for (const { rider, model } of this.models) this.poseRider(model, rider, alpha);

    const s = lerp(r.ps, r.s, alpha), x = lerp(r.px, r.x, alpha);
    this.camX = lerp(this.camX, x, 0.12);
    this.shake = Math.max(r.down > FALL_TIME - 0.4 ? 0.3 : 0, this.shake * 0.9);
    const jolt = () => (Math.random() - 0.5) * this.shake;
    const c = track.world(s - 5.2, this.camX * 0.92), t = track.world(s + 14, this.camX * 0.75);
    camera.position.set(c.x + jolt(), c.y + 2.6 + jolt(), c.z);
    camera.lookAt(t.x, t.y + 0.9, t.z);
    camera.rotateZ(-r.vx * 0.004);
    camera.fov = 62 + 20 * Math.min(1, r.v / (150 * KMH));
    camera.updateProjectionMatrix();
  }
}

function ribbon(st: RaceState) {
  const { track } = st, w = track.halfWidth, out = w + SIDEWALK;
  const pos: number[] = [], col: number[] = [];
  const strip = (s0: number, s1: number, x0: number, x1: number, y: number, hex: number) => {
    const c = new THREE.Color(hex);
    const [a, b, d, e] = [track.world(s0, x0), track.world(s0, x1), track.world(s1, x0), track.world(s1, x1)];
    for (const q of [a, b, d, b, e, d]) { pos.push(q.x, q.y + y, q.z); col.push(c.r, c.g, c.b); }
  };
  for (let s = 0; s < track.total; s += 5) {
    strip(s, s + 5, -w, w, 0, 0x55565a);
    strip(s, s + 5, w, out, 0.12, 0xb0a595);
    strip(s, s + 5, -out, -w, 0.12, 0xb0a595);
    if (s % 10 === 0) strip(s, s + 5, -0.1, 0.1, 0.02, 0xf2d75c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}
