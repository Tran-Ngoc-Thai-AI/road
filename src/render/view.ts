import * as THREE from 'three';
import { FALL_TIME, type HazardType, HAZARDS, KMH, RIVALS, VEHICLES, type VehicleType, WINDUP } from '../data';
import type { RaceEvent, RaceState, Rider } from '../sim/race';
import { MODEL, SHADOW_ONLY, textures } from './assets';
import { additive, buildCity, buildSkyline, CHUNK, THEMES } from './city';
import { Effects } from './effects';
import type { Props } from './props';
import { beacon, type Frame, hazardGeometry, RiderModel, vehicleGeometry } from './models';
import { Walkers } from './walkers';

const lerp = THREE.MathUtils.lerp;
const TINTS = [0xd8322a, 0x2f6fd0, 0xf0ead8, 0xf2c230, 0x3a9a58, 0xe87a2a, 0x8a4fb0, 0x59b8c4].map((c) => new THREE.Color(c));

/** nửa bề rộng vùng có bóng đổ (m) và cỡ ảnh bóng */
const SHADOW_R = 45, SHADOW_MAP = 2048;

const FRAMES: Frame[] = ['So', 'Con', 'Cub'];

/** Cùng một vật ở hai mức chi tiết. */
type Lod = { near: THREE.InstancedMesh; far: THREE.InstancedMesh; shade: THREE.InstancedMesh };
/** độ sáng đèn xe */
const LAMPS = { morning: 0.7, rain: 1.6, night: 2.4 };

/** Máy quay lệch ngang bao nhiêu (m). Không theo xe lên vỉa hè, vì ở đó có dù, cột điện và cây che kín màn hình. */
export function cameraX(x: number, halfWidth: number) {
  return THREE.MathUtils.clamp(x * 0.92, 0.3 - halfWidth, halfWidth - 0.3);
}

/** Dựng cảnh cho một chặng và vẽ trạng thái mô phỏng. */
export class RaceView {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(65, 1, 0.1, 900);
  private fleet = {} as Record<VehicleType, Lod>;
  private hazards = {} as Record<HazardType, Lod>;
  /** xa hơn mức này (m) thì dùng model ít tam giác, không đổ bóng */
  private near: number;
  private models: { rider: Rider; model: RiderModel }[] = [];
  private skyline: THREE.Mesh;
  private walkers: Walkers;
  private shadows: THREE.InstancedMesh;
  private trails?: THREE.InstancedMesh;
  private effects: Effects;
  private props: Props;
  private trims: THREE.Mesh[];
  /** 0 đến 1: góc nhìn đã mở rộng bao nhiêu vì Vọt */
  private rush = 0;
  private beam?: THREE.SpotLight;
  private rain?: THREE.LineSegments;
  private beacons: THREE.Mesh[] = [];
  private camX = 0;
  /** tay người chơi đang cầm vũ khí, theo cú đánh gần nhất */
  private hand = 1;
  private shake = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler(0, 0, 0, 'YXZ');
  private p = new THREE.Vector3();
  private size = new THREE.Vector3();
  private one = new THREE.Vector3(1, 1, 1);

  private env: THREE.WebGLRenderTarget;
  private sun: THREE.DirectionalLight;
  private sunAxes: THREE.Vector3[];

  constructor(private st: RaceState, renderer: THREE.WebGLRenderer, high: boolean, private calm = false) {
    const theme = THEMES[st.def.time];
    this.near = high ? 32 : 8;
    SHADOW_ONLY.visible = high;
    MODEL.emissiveIntensity = LAMPS[st.def.time];
    const backdrop = st.def.time === 'night' ? sky(theme.top, theme.horizon, theme.ground, high ? 4096 : 2048) : textures[`sky-${st.def.time}`], pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.background = backdrop;
    this.env = pmrem.fromEquirectangular(backdrop);
    pmrem.dispose();
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = theme.env;
    this.scene.fog = new THREE.Fog(theme.horizon, theme.near, theme.far);
    this.scene.add(new THREE.HemisphereLight(0xffffff, theme.ground, theme.hemi));
    const sun = this.sun = new THREE.DirectionalLight(theme.sunColor, theme.sun), z = new THREE.Vector3(-0.5, 1, 0.45).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(z).normalize();
    this.sunAxes = [right, z.clone().cross(right), z];
    sun.castShadow = high;
    sun.shadow.mapSize.setScalar(SHADOW_MAP);
    Object.assign(sun.shadow.camera, { left: -SHADOW_R, right: SHADOW_R, top: SHADOW_R, bottom: -SHADOW_R, near: 1, far: 260 });
    sun.shadow.bias = -0.0013;
    this.skyline = buildSkyline(st.def);
    this.walkers = new Walkers(st, this.near);
    this.effects = new Effects(st, blob());
    const city = buildCity(st.def, st.track);
    this.props = city.props;
    this.trims = city.trims;
    this.props.build(this.near);
    this.scene.add(sun, sun.target, city.group, this.props.group, this.skyline, this.walkers.group, this.effects.group);

    this.shadows = this.instanced(new THREE.PlaneGeometry(1.5, 1.4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0, map: blob(), transparent: true, opacity: high ? 0.55 : 0.75, depthWrite: false }), st.def.traffic + 12);
    if (st.def.time !== 'morning') {
      this.trails = this.instanced(trailGeometry(), additive({}), st.def.traffic + 12);
      this.beam = new THREE.SpotLight(0xffeebb, st.def.time === 'night' ? 30 : 8, 45, 0.5, 0.7, 0.3);
      this.scene.add(this.beam, this.beam.target);
    }
    if (st.def.time === 'rain') { this.rain = rainLines(); this.scene.add(this.rain); }

    for (const type of Object.keys(VEHICLES) as VehicleType[]) this.fleet[type] = this.lod((far) => vehicleGeometry(type, far), st.def.traffic);
    for (const type of Object.keys(HAZARDS) as HazardType[]) this.hazards[type] = this.lod((far) => hazardGeometry(type, far), 60);
    this.models.push({ rider: st.player, model: new RiderModel(({ cub: 'Cub', so: 'So', con: 'Con' } as Record<string, Frame>)[st.player.bike.id], { body: st.player.bike.color, shirt: 0xf0ead8, helmet: 0xd8322a }, 'Helmet', true) });
    st.rivals.forEach((rider, i) => this.models.push({ rider, model: new RiderModel(FRAMES[i % 3], { body: RIVALS[i].helmet, shirt: RIVALS[i].shirt, helmet: RIVALS[i].helmet }, i === 1 ? 'NonLa' : 'Helmet', i % 2 === 0) }));
    for (const { rider } of st.cops) {
      const model = new RiderModel('Con', { body: 0xf4f4f4, shirt: 0x27407a, helmet: 0xf4f4f4 }, 'Helmet', false, true);
      const lights = [beacon(-0.13, 0xff2030), beacon(0.13, 0x2060ff)];
      model.bike.add(...lights);
      this.beacons.push(...lights);
      this.models.push({ rider, model });
    }
    for (const { model } of this.models) this.scene.add(model.root);
  }

  private instanced(geo: THREE.BufferGeometry, mat: THREE.Material, max: number) {
    const im = new THREE.InstancedMesh(geo, mat, max);
    im.frustumCulled = false; // vật luôn ở quanh người chơi, khỏi tính lại khung bao mỗi khung hình
    im.count = 0;
    im.castShadow = mat === SHADOW_ONLY;
    im.receiveShadow = mat === MODEL;
    this.scene.add(im);
    return im;
  }

  private lod(build: (far: boolean) => THREE.BufferGeometry, max: number): Lod {
    const light = build(true);
    return { near: this.instanced(build(false), MODEL, max), far: this.instanced(light, MODEL, max), shade: this.instanced(light, SHADOW_ONLY, max) };
  }

  /** Thêm một bản sao, tự chọn mức chi tiết theo khoảng cách dọc đường. */
  private put(lod: Lod, rel: number, m: THREE.Matrix4, color?: THREE.Color) {
    const im = Math.abs(rel) < this.near ? lod.near : lod.far;
    if (im.count >= im.instanceMatrix.count) return;
    if (color) im.setColorAt(im.count, color);
    im.setMatrixAt(im.count++, m);
    if (im === lod.near) lod.shade.setMatrixAt(lod.shade.count++, m);
  }

  private matrix(s: number, x: number, flip: boolean, y = 0, scale = this.one) {
    const p = this.st.track.world(s, x);
    this.e.set(Math.atan(p.grade) * (flip ? -1 : 1), -p.heading + (flip ? Math.PI : 0), 0);
    return this.m.compose(this.p.set(p.x, p.y + y, p.z), this.q.setFromEuler(this.e), scale);
  }

  private poseRider(model: RiderModel, r: Rider, alpha: number) {
    const rel = r.s - this.st.player.s;
    model.root.visible = rel > -20 && rel < 330;
    if (!model.root.visible) return;
    const s = lerp(r.ps, r.s, alpha), x = lerp(r.px, r.x, alpha), p = this.st.track.world(s, x);
    const curb = Math.abs(x) > this.st.track.halfWidth ? 0.12 : 0;
    model.root.position.set(p.x, p.y + curb, p.z);
    model.root.rotation.set(Math.atan(p.grade), -p.heading, 0, 'YXZ');
    model.roll(s);
    if (r === this.st.player && r.attack) this.hand = r.attack.side;
    const side = r === this.st.player ? this.hand : r.attack?.side ?? (Math.sign(this.st.player.x - r.x) || 1);
    model.hold(r.weapon?.type, side);
    model.setFar(rel > this.near && r.down <= 0, r.down > 0);
    if (r.down > 0) model.poseFall(1 - r.down / FALL_TIME, r.thrown);
    else {
      model.poseRide(THREE.MathUtils.clamp(-r.vx * 0.055 - p.curve * r.v * r.v * 0.02, -0.6, 0.6), Math.sin(this.st.time * 38) * 0.012 * Math.min(1, r.v / 10));
      if (r.kicked > 0) model.root.rotation.z += Math.sin(this.st.time * 45) * 0.25;
      if (r.windup > 0) model.poseWindup(side, 1 - r.windup / WINDUP);
      if (r.attack) model.poseAttack(r.attack.type, r.attack.side, r.attack.t);
      // nhấp nháy khi đang được miễn va chạm
      model.root.visible = r.safe <= 0 || Math.floor(this.st.time * 12) % 2 === 0;
    }
  }

  /** Tia lửa và rung camera cho cú đánh có người chơi tham gia. */
  event(e: RaceEvent) {
    if (e.type !== 'hit') return;
    this.effects.hit(e);
    if (e.rider === this.st.player) this.shake = Math.max(this.shake, 0.16);
    else if (e.by === this.st.player) this.shake = Math.max(this.shake, e.weapon === 'chao' ? 0.18 : 0.09);
  }

  update(alpha: number) {
    const { st, camera } = this, { track, player: r } = st;
    const lods = [...Object.values(this.fleet), ...Object.values(this.hazards)];
    for (const { near, far, shade } of lods) near.count = far.count = shade.count = 0;
    this.shadows.count = 0;
    let t = 0;
    // vệt đèn hậu dài theo tốc độ; người chơi không có để khỏi che đường
    const trail = (s: number, x: number, v: number, back: number, wid: number, flip: boolean) => {
      if (this.trails && v > 5) this.trails.setMatrixAt(t++, this.matrix(s - (flip ? -back : back), x, flip, 0.76, this.size.set(wid, 1, v * 0.05)));
    };
    const shadow = (s: number, x: number, wid: number, len: number) =>
      this.shadows.setMatrixAt(this.shadows.count++, this.matrix(s, x, false, 0.035, this.size.set(wid * 1.5, 1, len * 1.15)));
    for (const v of st.vehicles) {
      const d = VEHICLES[v.type], vs = lerp(v.ps, v.s, alpha), vx = lerp(v.px, v.x, alpha);
      this.put(this.fleet[v.type], vs - r.s, this.matrix(vs, vx, v.cruise < 0), TINTS[Math.floor(v.tint * TINTS.length)]);
      trail(vs, vx, v.v, d.len / 2, d.wid * 0.7, v.cruise < 0);
      shadow(vs, vx, d.wid, d.len);
    }
    for (const h of st.hazards) {
      if (h.s < r.s - 20 || h.s > r.s + (this.near < 32 && Math.abs(h.x) > track.halfWidth ? 110 : 330)) continue; // mức Thấp: sạp trên vỉa hè ở xa không vẽ, để giữ số tam giác
      this.put(this.hazards[h.type], h.s - r.s, this.matrix(h.s, h.x, false, Math.abs(h.x) > track.halfWidth ? 0.12 : 0));
    }
    for (const im of lods.flatMap((l) => [l.near, l.far, l.shade])) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    for (const { rider, model } of this.models) {
      this.poseRider(model, rider, alpha);
      if (model.root.visible && rider.down === 0 && rider !== r) trail(lerp(rider.ps, rider.s, alpha), lerp(rider.px, rider.x, alpha), rider.v, 0.8, 0.2, false);
      if (model.root.visible) shadow(lerp(rider.ps, rider.s, alpha), lerp(rider.px, rider.x, alpha), 0.7, 1.9);
    }
    if (this.trails) { this.trails.count = t; this.trails.instanceMatrix.needsUpdate = true; }
    this.beacons.forEach((b, i) => { b.visible = Math.floor(st.time * 7) % 2 === i % 2; });
    this.shadows.instanceMatrix.needsUpdate = true;
    this.walkers.update();
    this.props.update(r.s);
    // khung cửa, gờ tường, quầng sáng: mỗi mảnh dài 100 m, ở xa thì không thấy nên khỏi vẽ
    this.trims.forEach((m) => { m.visible = Math.abs((m.userData.chunk + 0.5) * CHUNK - r.s) < CHUNK * 0.5 + this.near * 3.5; });
    this.effects.update();

    const s = lerp(r.ps, r.s, alpha), x = lerp(r.px, r.x, alpha);
    this.camX = lerp(this.camX, x, 0.12);
    this.shake = this.calm ? 0 : Math.max(r.down > FALL_TIME - 0.4 ? 0.3 : 0, this.shake * 0.9);
    this.rush = this.calm ? 0 : lerp(this.rush, r.boosting ? 1 : 0, 0.08);
    const jolt = () => (Math.random() - 0.5) * this.shake;
    const c = track.world(s - 5.2, cameraX(this.camX, track.halfWidth)), look = track.world(s + 14, this.camX * 0.75);
    camera.position.set(c.x + jolt(), c.y + 2.6 + jolt(), c.z);
    camera.lookAt(look.x, look.y + 0.9, look.z);
    camera.rotateZ(-r.vx * 0.004);
    camera.fov = 62 + 20 * Math.min(1, r.v / (150 * KMH)) + 9 * this.rush;
    camera.updateProjectionMatrix();

    this.skyline.position.set(c.x, c.y, c.z);
    this.aimSun(track.world(s + SHADOW_R * 0.6, 0));
    if (this.beam) {
      const a = track.world(s + 0.6, x), b = track.world(s + 14, x);
      this.beam.position.set(a.x, a.y + 1.3, a.z);
      this.beam.target.position.set(b.x, b.y, b.z);
    }
    if (this.rain) {
      this.rain.position.copy(camera.position);
      this.rain.rotation.y = -look.heading;
      // trôi xuống và lùi về phía sau theo tốc độ
      const k = (st.time * 1.6) % 1;
      this.rain.position.y -= k * 14;
    }
  }

  /** Dời vùng đổ bóng theo người chơi, từng nấc đúng một điểm ảnh bóng để mép bóng không rung. */
  private aimSun(at: { x: number; y: number; z: number }) {
    const step = (SHADOW_R * 2) / SHADOW_MAP, [right, up, dir] = this.sunAxes, { position, target } = this.sun;
    this.p.set(at.x, at.y, at.z);
    const a = Math.round(this.p.dot(right) / step) * step, b = Math.round(this.p.dot(up) / step) * step, d = this.p.dot(dir);
    target.position.set(0, 0, 0).addScaledVector(right, a).addScaledVector(up, b).addScaledVector(dir, d);
    position.copy(target.position).addScaledVector(dir, 130);
  }

  /** Trả bộ nhớ GPU khi đổi chặng. Vật liệu dùng chung (MODEL, SHADOW_ONLY, ảnh biển hiệu) được giữ lại. */
  dispose() {
    this.scene.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Points) {
        o.geometry.dispose();
        if (o.material !== MODEL && o.material !== SHADOW_ONLY) o.material.dispose();
      }
    });
    if (this.scene.background instanceof THREE.CanvasTexture) this.scene.background.dispose();
    this.models.forEach(({ model }) => model.dispose());
    this.env.dispose();
    this.sun.dispose();
  }
}

/** Vệt sáng nằm ngang, đỏ ở gần xe và tắt dần về sau. */
function trailGeometry() {
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), pos = g.getAttribute('position'), col: number[] = [];
  for (let i = 0; i < pos.count; i++) col.push(...(pos.getZ(i) < 0.5 ? [0.3, 0.02, 0.015] : [0, 0, 0]));
  return g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
}

let blobTexture: THREE.CanvasTexture | undefined;
/** Vệt tối mềm dưới gầm xe. */
function blob() {
  if (blobTexture) return blobTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grad.addColorStop(0, '#ffff');
  grad.addColorStop(0.5, '#fffa');
  grad.addColorStop(1, '#fff0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return (blobTexture = new THREE.CanvasTexture(c));
}

/** Trời đêm dạng ảnh toàn cảnh: nửa trên là trời, nửa dưới là màu đất, dùng cho cả nền và phản chiếu. */
function sky(top: string, horizon: number, ground: number, width: number) {
  const c = document.createElement('canvas');
  const height = width / 2, deg = width / 360;
  c.width = width; c.height = height;
  const g = c.getContext('2d')!, grad = g.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, top);
  grad.addColorStop(0.26, top);
  grad.addColorStop(0.49, `#${new THREE.Color(horizon).getHexString()}`);
  grad.addColorStop(0.56, `#${new THREE.Color(ground).getHexString()}`);
  g.fillStyle = grad;
  g.fillRect(0, 0, width, height);
  /** Đốm mờ, tâm và bán kính tính bằng độ; y là độ cao so với chân trời. */
  const haze = (x: number, y: number, rx: number, ry: number, color: string) => {
    g.save();
    g.translate(x * deg, (90 - y) * deg);
    g.scale(rx * deg, ry * deg);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    r.addColorStop(0, color); r.addColorStop(0.5, `${color.slice(0, 7)}${Math.round(parseInt(color.slice(7), 16) * 0.35).toString(16).padStart(2, '0')}`); r.addColorStop(1, `${color.slice(0, 7)}00`);
    g.fillStyle = r;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  for (let i = 0; i < 1500; i++) {
    const up = 90 * Math.random() ** 0.8;
    g.fillStyle = `hsla(${Math.random() < 0.3 ? 35 : 225}, 80%, 88%, ${Math.min(1, up / 25) * (0.25 + 0.75 * Math.random() ** 3)})`;
    const d = (Math.random() < 0.06 ? 0.2 : 0.11) * deg;
    g.beginPath(); g.arc(Math.random() * width, (90 - up) * deg, d, 0, 7); g.fill();
  }
  // đèn thành phố hắt lên trời, rồi mây mỏng
  for (let i = 0; i < 14; i++) haze(i * 26 + Math.random() * 12, 0, 26, 13 + Math.random() * 9, ['#c0508055', '#e0905055', '#7050c055'][i % 3]);
  for (let i = 0; i < 26; i++) haze(Math.random() * 360, 9 + Math.random() * 26, 12 + Math.random() * 16, 1 + Math.random() * 2, '#8a78b838');
  // trăng ở phía đường chạy tới
  const mx = 97, my = 21;
  haze(mx, my, 17, 17, '#8fa4ff50');
  haze(mx, my, 5, 5, '#dfe6ff70');
  g.fillStyle = '#fdf6df';
  g.beginPath(); g.arc(mx * deg, (90 - my) * deg, 1.9 * deg, 0, 7); g.fill();
  g.fillStyle = '#d9d2c2';
  for (const [x, y, r] of [[-0.7, -0.5, 0.45], [0.4, 0.3, 0.6], [0.6, -0.8, 0.3], [-0.5, 0.8, 0.35]]) { g.beginPath(); g.arc((mx + x) * deg, (90 - my + y) * deg, r * deg, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Hai lớp hạt giống nhau xếp chồng, cách nhau 14 m, để vòng lặp rơi không bị giật. */
function rainLines() {
  const pos: number[] = [];
  for (let i = 0; i < 700; i++) {
    const x = (Math.random() - 0.5) * 26, y = Math.random() * 14 - 7, z = -Math.random() * 26 + 1;
    for (const d of [0, 14]) pos.push(x, y + d, z, x + 0.05, y + d + 0.7, z - 0.22);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xcfe0ee, transparent: true, opacity: 0.4, fog: false }));
  m.frustumCulled = false;
  return m;
}
