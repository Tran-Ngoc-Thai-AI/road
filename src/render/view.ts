import * as THREE from 'three';
import { KMH, SIDEWALK } from '../data';
import type { RaceState } from '../sim/race';

const lerp = THREE.MathUtils.lerp;

/** Dựng cảnh cho một chặng và vẽ trạng thái mô phỏng. */
export class RaceView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(65, 1, 0.1, 900);
  private bike: THREE.Mesh;
  private camX = 0;

  constructor(private st: RaceState) {
    this.scene.background = new THREE.Color(0x9cc9e8);
    this.scene.fog = new THREE.Fog(0x9cc9e8, 80, 320);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x665544, 2.5));
    this.scene.add(ribbon(st));
    this.bike = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 1.8), new THREE.MeshLambertMaterial({ color: st.player.bike.color }));
    this.scene.add(this.bike);
  }

  update(alpha: number) {
    const { track, player: r } = this.st;
    const s = lerp(r.ps, r.s, alpha), x = lerp(r.px, r.x, alpha);
    const p = track.world(s, x);
    this.bike.position.set(p.x, p.y + 0.7, p.z);
    this.bike.rotation.set(0, -p.heading, -r.vx * 0.06, 'YXZ');

    this.camX = lerp(this.camX, x, 0.15);
    const c = track.world(s - 6, this.camX * 0.9), t = track.world(s + 14, this.camX * 0.75);
    this.camera.position.set(c.x, c.y + 2.7, c.z);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(t.x, t.y + 0.9, t.z);
    this.camera.fov = 62 + 20 * Math.min(1, r.v / (150 * KMH));
    this.camera.updateProjectionMatrix();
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
