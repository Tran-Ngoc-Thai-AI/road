import * as THREE from 'three';
import { type RaceDef, SIDEWALK, START_S, type Zone } from '../data';
import { makeRng } from '../sim/rng';
import type { Track } from '../sim/track';
import { textures } from './assets';
import { Props } from './props';
import { bannerUV, type BANNERS, SHOP_COUNT, shopColor, shopUV, signAtlas, type UV, WHITE_UV } from './signs';

/** Màu trời, sương và ánh sáng theo thời điểm trong ngày. */
export const THEMES = {
  morning: { top: '#4f9fe0', horizon: 0xf3dcb4, near: 90, far: 330, hemi: 0.5, env: 0.75, ground: 0x8a7458, sun: 3.6, sunColor: 0xffe2b0, road: 0x56555a, sign: 0.95, lit: 0, skyline: 0xd4c3a8 },
  rain: { top: '#4d5a68', horizon: 0x8d9aa5, near: 40, far: 260, hemi: 0.6, env: 1, ground: 0x4c5560, sun: 0.8, sunColor: 0xcfe0f0, road: 0x3b4048, sign: 0.85, lit: 0.35, skyline: 0x7c8995 },
  night: { top: '#070a1e', horizon: 0x2a2147, near: 60, far: 300, hemi: 1.5, env: 1.3, ground: 0x2a2440, sun: 0.5, sunColor: 0x8fa0ff, road: 0x4a4752, sign: 1.25, lit: 0.6, skyline: 0x1c1735 },
} as const;

export const CHUNK = 100;
/** một ảnh texture phủ bao nhiêu mét */
const TILE = { road: 8, walk: 2.4, wall: 4.5, grass: 3 };
const WALLS = [0xf2d9a0, 0xe9b98a, 0xa9cfc4, 0xf3ead6, 0xd98f77, 0xbcd3e8, 0xf0c95c, 0xc8d8a8, 0xe7c3c9, 0xd8d2c4, 0x8fbcae];
const GATES = [0x7c8b94, 0x4a5a66, 0x3f3a38, 0x9aa7a0, 0x57473c];
const FRAMES = [0xf4f0e4, 0x2f6b58, 0x3f7f9a, 0x6b4a2a, 0x8a9aa0, 0x5d6b70];
const PANES = [0x2a3d4d, 0x34495a, 0x22323f, 0x3b5364];
const AWNINGS = [0xc8342b, 0x2f6fd0, 0x2f8a5a, 0xe8902e, 0xe9e2cf];
const NEON = [0xffe2a0, 0xffd27a, 0xcfe8ff, 0xffb6dd, 0xa8ffe9];

const colorCache = new Map<number, [number, number, number]>();
const rgb = (hex: number) => {
  let c = colorCache.get(hex);
  if (!c) colorCache.set(hex, (c = new THREE.Color(hex).toArray() as [number, number, number]));
  return c;
};

/** Vật liệu cộng sáng. Sương làm nó tắt dần thay vì sáng lên như vật liệu thường. */
export function additive(p: THREE.MeshBasicMaterialParameters) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...p });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= 1.0 - smoothstep( fogNear, fogFar, vFogDepth );\n#endif');
  };
  return m;
}

let spot: THREE.DataTexture | undefined;
/** Đốm sáng tròn, tắt mềm về mép. */
function falloff() {
  if (spot) return spot; // dùng chung cho mọi chặng, kẻo mỗi lần đổi chặng lại nạp thêm một ảnh
  const n = 32, data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / n * 2 - 1, y = (Math.floor(i / n) + 0.5) / n * 2 - 1;
    data.fill(255 * Math.max(0, 1 - x * x - y * y) ** 2, i * 4, i * 4 + 4);
  }
  const t = new THREE.DataTexture(data, n, n);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return (spot = t);
}

/** Gom tứ giác thành một hình duy nhất. */
class Quads {
  pos: number[] = []; col: number[] = []; uv: number[] = [];
  add(a: number[], b: number[], c: number[], d: number[], hex: number, shade = 1, uv: UV = WHITE_UV, shadeFar = shade) {
    const [r, g, bl] = rgb(hex);
    for (const p of [a, b, c, a, c, d]) { const k = p === a || p === b ? shade : shadeFar; this.pos.push(...p); this.col.push(r * k, g * k, bl * k); }
    const [u0, v0, u1, v1] = uv;
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  mesh(mat: THREE.Material, uv: boolean, castShadow = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    return m;
  }
}

/** Hệ tọa độ bên lề đường: o là khoảng cách tính từ tim đường ra ngoài, b là dọc theo đường. */
type Frame = (o: number, y: number, b: number) => number[];
function frameAt(track: Track, s: number, side: number): Frame {
  const p = track.at(s), cx = Math.cos(p.heading), sx = Math.sin(p.heading);
  return (o, y, b) => [p.x + cx * side * o + sx * b, p.y + y, p.z + sx * side * o - cx * b];
}

/** Chỉ tường mới truyền from: có texture, dời đi from mét để hai nhà cạnh nhau không giống vết. */
function block(q: Quads, f: Frame, o0: number, o1: number, y0: number, y1: number, b0: number, b1: number, hex: number, shade: number | ((y: number) => number) = 1, from?: number) {
  const [low, high] = typeof shade === 'number' ? [shade, shade] : [shade(y0), shade(y1)];
  const uv = (u0: number, v0: number, u1: number, v1: number): UV => (from === undefined ? WHITE_UV : [(u0 + from) / TILE.wall, v0 / TILE.wall, (u1 + from) / TILE.wall, v1 / TILE.wall]);
  q.add(f(o0, y0, b0), f(o0, y0, b1), f(o0, y1, b1), f(o0, y1, b0), hex, low, uv(b0, y0, b1, y1), high);
  q.add(f(o0, y0, b0), f(o1, y0, b0), f(o1, y1, b0), f(o0, y1, b0), hex, low, uv(o0, y0, o1, y1), high);
  q.add(f(o0, y0, b1), f(o1, y0, b1), f(o1, y1, b1), f(o0, y1, b1), hex, low, uv(o0, y0, o1, y1), high);
  q.add(f(o0, y1, b0), f(o0, y1, b1), f(o1, y1, b1), f(o1, y1, b0), hex, high, uv(b0, o0, b1, o1));
}

/** Tấm phẳng quay ra đường. Chữ luôn đọc xuôi từ phía lòng đường. */
function panel(q: Quads, f: Frame, side: number, o: number, y0: number, y1: number, b0: number, b1: number, hex: number, shade = 1, uv?: UV, top = shade) {
  const [l, r] = side > 0 ? [b1, b0] : [b0, b1];
  q.add(f(o, y0, l), f(o, y0, r), f(o, y1, r), f(o, y1, l), hex, shade, uv, top);
}

export function buildCity(def: RaceDef, track: Track): { group: THREE.Group; props: Props; trims: THREE.Mesh[] } {
  const theme = THEMES[def.time], rng = makeRng(def.id.length * 7919 + 17);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)];
  const range = (a: number, b: number) => a + (b - a) * rng();
  const night = def.time === 'night';
  const w = track.halfWidth, edge = w + SIDEWALK, props = new Props();
  const chunks = Array.from({ length: Math.ceil(track.total / CHUNK) }, () => ({ lit: new Quads(), road: new Quads(), walk: new Quads(), grass: new Quads(), wall: new Quads(), glow: new Quads(), water: new Quads(), trim: new Quads(), glass: new Quads(), spill: new Quads() }));
  const at = (s: number) => chunks[Math.min(chunks.length - 1, Math.max(0, Math.floor(s / CHUNK)))];

  /** Tường ban ngày sẫm ở chân vì bụi và ít nắng; ban đêm thì ngược lại, chân tường được đèn phố hắt sáng. */
  const weather = (k: number) => (y: number) => k * (night ? 1.2 - 0.5 * Math.min(1, y / 16) : 0.8 + 0.2 * Math.min(1, y / 6));

  /** Quầng sáng nằm trên mặt đường, tâm ở mét s và cách tim đường o, tỏa ra rs dọc đường và ro ngang đường. */
  const spill = (s: number, side: number, o: number, rs: number, ro: number, hex: number, k: number) => {
    const n = Math.ceil(rs / 2.5);
    for (let i = 0; i < n; i++) {
      const v0 = i / n, v1 = (i + 1) / n, a = frameAt(track, s + (v0 * 2 - 1) * rs, side), b = frameAt(track, s + (v1 * 2 - 1) * rs, side);
      // cắt ở mép vỉa hè vì vỉa hè cao hơn lòng đường
      for (const [o0, o1, y] of [[Math.max(-w, o - ro), Math.min(w, o + ro), 0.035], [Math.max(w, o - ro), Math.min(edge, o + ro), 0.15]]) {
        if (o1 <= o0) continue;
        const u0 = (o0 - o + ro) / (2 * ro), u1 = (o1 - o + ro) / (2 * ro);
        at(s).spill.add(a(o0, y, 0), a(o1, y, 0), b(o1, y, 0), b(o0, y, 0), hex, k, [u0, v0, u1, v1]);
      }
    }
  };
  /** Biển hiệu hắt màu xuống đường; đường ướt kéo vệt dài hơn. */
  const signSpill = (s: number, side: number, hw: number, sign: number) => {
    if (night) spill(s, side, edge - 1, hw * 1.25, 6.5, shopColor(sign), 0.6);
    else if (def.time === 'rain') spill(s, side, edge - 1, hw, 9, shopColor(sign), 0.3);
  };

  /** Đèn đường cách nhau 30 m, giả ánh sáng bằng màu mặt đường. */
  const lamp = (s: number) => (night ? 0.6 + 0.7 * Math.exp(-(((s % 30) - 15) ** 2) / 45) : 1);

  const strip = (kind: 'road' | 'walk' | 'grass', s: number, len: number, x0: number, x1: number, y: number, hex: number, shade = 1, y1 = y) => {
    const l0 = lamp(s), l1 = lamp(s + len);
    const a = frameAt(track, s, 1), b = frameAt(track, s + len, 1), t = TILE[kind];
    at(s)[kind].add(a(x0, y, 0), a(x1, y1, 0), b(x1, y1, 0), b(x0, y, 0), hex, shade * l0, [x0 / t, s / t, (x1 + y1 - y) / t, (s + len) / t], shade * l1);
  };

  /** Chi tiết nhỏ trên mặt đường: rãnh sát lề, nắp cống thoát nước, vết vá nhựa, mũi tên trước vạch sang đường. */
  const roadRng = makeRng(31);
  const detail = (s: number, crossing: boolean) => {
    for (const k of [-1, 1]) {
      strip('road', s, 5, k * (w - 0.5), k * w, 0.012, theme.road, 0.72);
      if (s % 30 === 0) {
        strip('road', s + 1, 0.9, k * (w - 0.5), k * (w - 0.06), 0.018, 0x1c1c20);
        for (let i = 0; i < 4; i++) strip('road', s + 1.1 + i * 0.2, 0.09, k * (w - 0.46), k * (w - 0.1), 0.024, 0x77777c);
      }
    }
    if (roadRng() < 0.16) { const x = (roadRng() * 2 - 1) * (w - 2.6), hw = 0.5 + roadRng() * 0.9; strip('road', s + roadRng(), 1.4 + roadRng() * 2.4, x - hw, x + hw, 0.012, theme.road, 0.74 + roadRng() * 0.1); }
    if (crossing) for (const x of [-0.75, -0.25, 0.25, 0.75].map((k) => k * w)) {
      const dir = x > 0 ? 1 : -1, tail = x > 0 ? s - 16 : s + 19, h = tail + dir * 2.2, a = frameAt(track, h, 1), b = frameAt(track, h + dir * 1.3, 1);
      strip('road', Math.min(tail, h), 2.2, x - 0.09, x + 0.09, 0.02, 0xe8e8e8);
      at(h).road.add(a(x - 0.38, 0.02, 0), a(x + 0.38, 0.02, 0), b(x, 0.02, 0), b(x, 0.02, 0), 0xe8e8e8, lamp(h));
    }
  };

  const pave = () => {
    for (let s = 0; s < track.total; s += 5) {
      const zone = track.segmentAt(s).zone, patch = 0.94 + rng() * 0.1, crossing = s % 250 === 100 && zone !== 'bridge';
      strip('road', s, 5, -w, w, 0, theme.road, patch);
      detail(s, crossing);
      if (s % 10 === 0 && !crossing) for (const x of [-0.12, 0.12]) strip('road', s, 6, x - 0.06, x + 0.06, 0.02, 0xf2c94c);
      if (s % 10 === 0 && !crossing) for (const x of [-w / 2, w / 2]) strip('road', s, 3, x - 0.06, x + 0.06, 0.02, 0xe8e8e8);
      for (const k of [-1, 1]) {
        strip('walk', s, 5, k * w, k * w, 0, 0xc9c2b4, 1, 0.12);
        strip('walk', s, 5, k * w, k * edge, 0.12, zone === 'bridge' ? 0x8f8c88 : s % 10 ? 0xb39a86 : 0xa88d79);
        if (zone === 'park') for (const [a, b] of [[0, 8], [8, 75 - edge]]) strip('grass', s, 5, k * (edge + a), k * (edge + b), 0.05, 0x7fae4e, (night ? 0.6 : 1) * (a ? 0.86 : 0.95 + rng() * 0.1));
        else if (zone !== 'bridge') strip('walk', s, 5, k * edge, k * 75, 0.05, 0x8d8474);
      }
      if (crossing) for (let x = -w + 0.6; x < w - 0.5; x += 1.1) strip('road', s, 3, x, x + 0.6, 0.025, 0xf0f0f0);
    }
  };

  /** Ma trận đặt model: +z của model quay ra lòng đường, x dọc mặt nhà. scale tính theo x, y, z. */
  const place = (s: number, side: number, o: number, y: number, b: number, scale: [number, number, number] = [1, 1, 1], turn = 0) => {
    const f = frameAt(track, s, side), p = f(o, y, b), q = f(o - 1, y, b), m = new THREE.Matrix4();
    m.makeRotationY(Math.atan2(q[0] - p[0], q[2] - p[2]) + turn).scale(new THREE.Vector3(...scale));
    return m.setPosition(p[0], p[1], p[2]);
  };

  /** Ô kính sáng đèn: sáng nhất gần trần, có khi kéo rèm lưng chừng. */
  const litPane = (s: number, side: number, o: number, y0: number, y1: number, b0: number, b1: number) => {
    const { glow } = at(s), f = frameAt(track, s, side), hex = pick(NEON), k = range(0.55, 1) * (night ? 1.1 : 0.95);
    panel(glow, f, side, o, y0, y1, b0, b1, hex, k * 0.45, undefined, k * 1.15);
    const drape = rng();
    if (drape < 0.3) panel(glow, f, side, o - 0.01, y1 - (y1 - y0) * range(0.25, 0.6), y1, b0, b1, hex, k * 0.62);
    else if (drape < 0.5) panel(glow, f, side, o - 0.01, y0, y1, b0, b0 + (b1 - b0) * range(0.2, 0.35), hex, k * 0.4, undefined, k * 0.6);
  };

  /** Khung cửa nổi lên 12 cm quanh ô kính, có bệ và thanh chia, nên nhìn như cửa lõm vào tường. */
  const windowAt = (s: number, side: number, o: number, y: number, b: number, ww: number, wh: number, frame: number, base: number, bars = 1) => {
    const { trim: lit, glass } = at(s), f = frameAt(track, s, side), on = rng() < theme.lit, hw = ww / 2, t = 0.09, d = 0.12;
    if (on) litPane(s, side, o - 0.015, y, y + wh, b - hw, b + hw); else panel(glass, f, side, o - 0.015, y, y + wh, b - hw, b + hw, pick(PANES));
    block(lit, f, o - d, o, y, y + wh, b - hw - t, b - hw, frame, base);
    block(lit, f, o - d, o, y, y + wh, b + hw, b + hw + t, frame, base);
    block(lit, f, o - d, o, y + wh, y + wh + t, b - hw - t, b + hw + t, frame, base);
    block(lit, f, o - d - 0.1, o, y - t, y, b - hw - t - 0.05, b + hw + t + 0.05, frame, base * 1.05);
    for (let i = 1; i <= bars; i++) { const x = b - hw + (ww * i) / (bars + 1); panel(lit, f, side, o - 0.05, y, y + wh, x - 0.03, x + 0.03, frame, base); }
    panel(lit, f, side, o - 0.05, y + wh * 0.68, y + wh * 0.68 + 0.05, b - hw, b + hw, frame, base);
  };

  /** Mái hiên bạt sọc, có diềm rủ. */
  const awning = (s: number, side: number, o: number, y: number, hw: number) => {
    const { lit } = at(s), f = frameAt(track, s, side), color = pick(AWNINGS), out = o - range(1.2, 1.9), drop = 0.55, n = Math.round(hw * 4), striped = rng() < 0.65;
    for (let i = 0; i < n; i++) {
      const b0 = -hw + (i * hw * 2) / n, b1 = b0 + (hw * 2) / n, hex = striped && i % 2 ? 0xf3ecdc : color, mid = (b0 + b1) / 2;
      lit.add(f(o, y, b0), f(o, y, b1), f(out, y - drop, b1), f(out, y - drop, b0), hex);
      lit.add(f(out, y - drop, b0), f(out, y - drop, b1), f(out, y - drop - 0.17, b1), f(out, y - drop - 0.17, b0), hex, 0.9);
      lit.add(f(out, y - drop - 0.17, b0), f(out, y - drop - 0.17, b1), f(out, y - drop - 0.27, mid), f(out, y - drop - 0.27, mid), hex, 0.9);
    }
  };

  /** Tầng trệt mở cửa: hốc sâu 2,1 m có sàn, trần, tường và đồ bày bán thật. */
  const shopfront = (s: number, side: number, o: number, width: number, wall: number) => {
    const { lit, glow } = at(s), f = frameAt(track, s, side), hw = width / 2 - 0.22, back = o + 2.1, top = 2.85;
    const q = night ? glow : lit, inside = night ? pick(NEON) : pick([0xe8dcc0, 0xc9d6d0, 0xe6cfae, 0xd4d4cc]), k = night ? 0.62 : 0.85;
    panel(q, f, side, back, 0.12, top, -hw, hw, inside, k);
    for (const b of [-hw + 0.01, hw - 0.01]) q.add(f(o, 0.12, b), f(back, 0.12, b), f(back, top, b), f(o, top, b), inside, k * 0.8);
    q.add(f(o, top, -hw), f(o, top, hw), f(back, top, hw), f(back, top, -hw), inside, k * 0.7);
    q.add(f(o, 0.125, -hw), f(o, 0.125, hw), f(back, 0.125, hw), f(back, 0.125, -hw), 0xa89c8a, k * 0.8);
    for (const b of [-width / 2, hw]) block(at(s).wall, f, o, o + 2.3, 0, top, b, b + 0.22, wall, night ? 0.8 : 1, s); // tường hai bên
    props.add(pick(['ShopGoods', 'ShopFood', 'ShopCloth'] as const), s, place(s, side, o, 0.12, 0, [(hw * 2) / 4.25, 1, 1]), pick(AWNINGS));
  };

  /** Hông nhà nhô cao hơn nhà liền trước: cửa sổ nhỏ, vệt ố và đôi khi một bảng quảng cáo sơn tường. */
  const gable = (s: number, side: number, o: number, b: number, y0: number, y1: number, wall: number, frame: number) => {
    const { trim, glow, glass } = at(s), f = frameAt(track, s, side), k = weather(night ? 0.8 : 1), z = b - 0.03;
    const face = (q: Quads, u0: number, u1: number, v0: number, v1: number, hex: number, shade: number, d = 0, uv?: UV) => {
      const [l, r] = side > 0 ? [o + u0, o + u1] : [o + u1, o + u0];
      q.add(f(l, v0, z - d), f(r, v0, z - d), f(r, v1, z - d), f(l, v1, z - d), hex, shade, uv);
    };
    for (let i = 0; i < 4; i++) { const u = range(0.6, 9), len = range(0.8, Math.min(4, y1 - y0)); face(trim, u, u + range(0.12, 0.4), y1 - len, y1, wall, k(y1) * 0.84); }
    if (y1 - y0 > 3.2 && rng() < 0.3) { face(glow, 1.2, 6.8, y1 - 2.6, y1 - 1.1, 0xffffff, theme.sign * 0.85, 0.02, shopUV(Math.floor(rng() * SHOP_COUNT))); return; }
    for (let y = y1 - 2.5; y > y0 + 0.3; y -= 3.3) for (const u of [2, 5.6]) {
      if (rng() < 0.35) continue;
      const on = rng() < theme.lit;
      face(trim, u - 0.1, u + 1.1, y - 0.1, y + 1.4, frame, k(y));
      face(on ? glow : glass, u, u + 1, y, y + 1.3, on ? pick(NEON) : pick(PANES), 1, 0.02);
      face(trim, u + 0.47, u + 0.53, y, y + 1.3, frame, k(y), 0.04);
    }
  };

  /** Trả về chiều cao nhà. prev là chiều cao nhà liền trước. */
  const house = (s: number, side: number, width: number, market: boolean, prev: number) => {
    const { lit, wall: walls, glow } = at(s), f = frameAt(track, s, side), hw = width / 2;
    const floors = 1 + Math.floor(rng() * 4.4), fh = 3.3, o = edge + (rng() < 0.3 ? 0.5 : 0), h = 3.9 + floors * fh;
    const wall = pick(WALLS), base = night ? 0.8 : 1, shade = base * range(0.95, 1.12), trim = pick([0xf4efe2, 0xe8e2d4, 0xd8cdb8]), frame = pick(FRAMES);
    const open = rng() < (night ? 0.75 : 0.8);
    // tường lùi vào sau cửa hàng mở; phần trên vẫn sát vỉa hè
    block(walls, f, o, o + 11, open ? 2.85 : 0, h, -hw, hw, wall, weather(shade), s);
    if (h > prev + 1.5) gable(s, side, o, -hw, prev, h, wall, frame);
    if (open) { block(walls, f, o + 2.2, o + 11, 0, 2.85, -hw, hw, wall, shade, s); shopfront(s, side, o, width, wall); }
    else {
      // cửa cuốn có gân ngang
      const gate = pick(GATES), n = 14;
      for (let i = 0; i < n; i++) { const y = 0.12 + (i * 2.68) / n; panel(lit, f, side, o - (i % 2 ? 0.03 : 0.05), y, y + 2.68 / n, -hw + 0.3, hw - 0.3, gate, i % 2 ? 0.82 : 1.05); }
      block(lit, f, o - 0.18, o, 2.72, 2.95, -hw + 0.25, hw - 0.25, gate, 0.9);
      if (rng() < 0.5) props.add('Planter', s, place(s, side, o - 0.35, 0.12, 0));
    }
    if (open || rng() < 0.6) {
      block(lit, f, o - 0.16, o, 2.9, 4.2, -hw + 0.08, hw - 0.08, 0x3a3c42, base);
      const sign = Math.floor(rng() * SHOP_COUNT);
      panel(glow, f, side, o - 0.18, 2.95, 4.15, -hw + 0.12, hw - 0.12, 0xffffff, theme.sign, shopUV(sign));
      signSpill(s, side, hw, sign);
      // biển vẫy nhô ra đường
      if (rng() < 0.45) {
        const uv = shopUV(Math.floor(rng() * SHOP_COUNT)), y = range(4.6, 6);
        const [oa, ob] = side > 0 ? [o - 2.1, o] : [o, o - 2.1];
        for (const d of [0, 0.1]) glow.add(f(oa, y, hw - 0.3 - d), f(ob, y, hw - 0.3 - d), f(ob, y + 0.62, hw - 0.3 - d), f(oa, y + 0.62, hw - 0.3 - d), 0xffffff, theme.sign, uv);
        block(lit, f, o - 2.14, o, y - 0.05, y, hw - 0.42, hw - 0.28, 0x3a3c42); block(lit, f, o - 2.14, o, y + 0.62, y + 0.67, hw - 0.42, hw - 0.28, 0x3a3c42);
      }
    }
    if (market || rng() < 0.35) awning(s, side, o - 0.05, 2.85, hw - 0.05);
    if (rng() < 0.45) props.add(rng() < 0.5 ? 'BikeCub' : 'BikeSo', s, place(s, side, o - 0.55, 0.12, range(-0.6, 0.6), [1, 1, 1], Math.PI / 2 + range(-0.25, 0.25)), pick(AWNINGS));
    else if (rng() < 0.2) props.add('Bin', s, place(s, side, o - 0.5, 0.12, hw - 0.6), pick([0x2f8a5a, 0x3f7f9a, 0x4a5a66]));
    // gờ ngang mỗi tầng và hai trụ nổi cho mặt nhà có chiều sâu
    const pilaster = rng() < 0.5;
    for (let i = 1; i <= floors; i++) block(lit, f, o - 0.1, o, 3.3 + (i - 1) * fh + (i > 1 ? 0 : 1), 3.45 + (i - 1) * fh + (i > 1 ? 0 : 1), -hw, hw, trim, base);
    if (pilaster) for (const b of [-hw, hw - 0.2]) block(lit, f, o - 0.07, o, 4.45, h, b, b + 0.2, trim, base);
    for (let i = 1; i <= floors; i++) {
      const y = 2 + i * fh, style = rng(), color = pick(FRAMES);
      if (style < 0.5) {
        const w1 = width * 0.44; // cửa ra ban công
        windowAt(s, side, o, y - 0.75, 0, w1, 2.25, frame, base, 3);
        props.add(rng() < 0.6 ? 'BalconyIron' : 'BalconyStone', s, place(s, side, o, y - 1.0, 0, [(width - 0.3) / 4.05, 1, 1]), color);
      } else {
        for (const k of [-1, 1]) windowAt(s, side, o, y - 0.1, k * width * 0.24, width * 0.27, 1.5, frame, base);
        if (style < 0.68) for (const k of [-1, 1]) props.add('Cage', s, place(s, side, o - 0.05, y - 0.15, k * width * 0.24, [(width * 0.27 + 0.2) / 1.7, 0.92, 1]), color);
        else if (style < 0.8 && width > 5) props.add('Shutters', s, place(s, side, o - 0.05, y - 0.1, 0, [0.8, 0.95, 1]), color);
      }
      if (rng() < 0.5 && (i > 1 || style < 0.5)) props.add('AC', s, place(s, side, o, y + (style < 0.5 ? 1.0 : -0.75), hw - 0.65));
    }
    // mái: tường chắn, tum cầu thang, bồn nước, ăng-ten
    const roof = rng();
    if (roof < 0.72) {
      for (const [a, b, c, d] of [[o - 0.12, o + 0.08, -hw, hw], [o, o + 11, -hw, -hw + 0.15], [o, o + 11, hw - 0.15, hw]]) block(lit, f, a, b, h, h + 0.75, c, d, trim, base * 0.95);
      block(lit, f, o - 0.2, o + 0.15, h + 0.75, h + 0.87, -hw - 0.02, hw + 0.02, trim, base * 1.05);
      if (roof < 0.4) block(walls, f, o + 4, o + 8, h, h + 2.6, -hw + 0.4, hw - 0.6, wall, weather(shade * 0.95), s);
      if (rng() < 0.7) props.add('Tank', s, place(s, side, o + 2.2, h, range(-0.5, 0.5)));
      if (rng() < 0.5) props.add('Antenna', s, place(s, side, o + 1.2, h, hw - 0.7));
    } else {
      const tile = pick([0xa5452f, 0x8f3d2a, 0x7d8a92, 0x3f7f9a]), n = 9;
      // mái tôn gợn sóng
      for (let i = 0; i < n * 2; i++) { const b0 = -hw - 0.1 + (i * (width + 0.2)) / n / 2, b1 = b0 + (width + 0.2) / n / 2, up = i % 2 ? [0.1, 0] : [0, 0.1]; lit.add(f(o - 0.5, h + up[0], b0), f(o - 0.5, h + up[1], b1), f(o + 11, h + 1.9 + up[1], b1), f(o + 11, h + 1.9 + up[0], b0), tile, base * (i % 2 ? 0.86 : 1.05)); }
      for (const k of [-1, 1]) lit.add(f(o, h, k * hw), f(o + 11, h, k * hw), f(o + 11, h + 1.9, k * hw), f(o, h + 0.1, k * hw), wall, base * 0.9);
    }
    return h;
  };

  const tower = (s: number, side: number, width: number) => {
    const { lit, wall, glow, glass, trim } = at(s), f = frameAt(track, s, side), hw = width / 2, h = range(26, 62), o = edge + 1.5;
    const tone = pick([0x6f8fa8, 0x8a9aa5, 0xb8b2a4, 0x54708a, 0xa8b8bd]), slab = pick([0xd8d8d0, 0xc4ccd0, 0xb0a894]), base = night ? 0.8 : 1.1;
    block(wall, f, o, o + 16, 0, h, -hw, hw, tone, weather(base), s);
    block(lit, f, o - 1.4, o, 3.7, 4.15, -hw + 0.6, hw - 0.6, 0xe8e2d4);
    block(lit, f, o - 0.3, o + 16.3, h, h + 1.1, -hw - 0.15, hw + 0.15, slab, base * 0.9);
    block(lit, f, o + 4, o + 10, h + 1.1, h + 4, -hw * 0.45, hw * 0.45, slab, base * 0.8);
    const bays = Math.round(width / 5), bay = (width - 1.2) / bays;
    for (let i = 0; i < bays; i++) {
      const b = -hw + 0.6 + i * bay;
      if (night) {
        const hex = pick(NEON);
        panel(glow, f, side, o - 0.05, 0.12, 2.5, b + 0.2, b + bay - 0.2, hex, 0.3, undefined, 0.85);
        // kệ hàng nhìn qua kính
        for (const y of [0.75, 1.35]) {
          panel(glow, f, side, o - 0.06, y, y + 0.05, b + 0.3, b + bay - 0.3, hex, 0.22);
          for (let x = b + 0.4; x < b + bay - 0.6; x += range(0.3, 0.7)) panel(glow, f, side, o - 0.06, y + 0.05, y + range(0.2, 0.45), x, x + range(0.15, 0.28), pick(AWNINGS), 0.55);
        }
      } else panel(glass, f, side, o - 0.05, 0.12, 2.5, b + 0.2, b + bay - 0.2, 0x2e3f4c);
      for (let k = 0; k <= 3; k++) { const x = b + 0.2 + (k * (bay - 0.4)) / 3; block(lit, f, o - 0.12, o, 0.12, 2.5, x - 0.04, x + 0.04, 0xb9bcc2); }
      const sign = Math.floor(rng() * SHOP_COUNT);
      panel(glow, f, side, o - 0.1, 2.6, 3.5, b + 0.1, b + bay - 0.1, 0xffffff, theme.sign, shopUV(sign));
      signSpill(s + b + bay / 2, side, bay / 2, sign);
      block(lit, f, o - 1.35, o - 1.05, 0, 3.7, b - 0.15, b + 0.15, 0xd8d2c4, base);
    }
    for (const k of [-0.6, 0, 0.6]) if (rng() < 0.6) props.add('Planter', s, place(s, side, o - 1.7, 0.12, k * hw, [1.2, 1.4, 1.2]));
    // dải neon chạy dọc mép nhà
    if (night) for (const k of [-1, 1]) panel(glow, f, side, o - 0.24, 4.2, h, k * hw - 0.12, k * hw + 0.12, pick([0xff3d8b, 0x2de2ff, 0xffd23d, 0x9b5bff]), 4);
    // ba kiểu mặt đứng: ô cửa rời, dải kính ngang, vách kính liền
    const look = rng(), fins = look < 0.35, gap = 2.4, [pw, py, ph] = look < 0.35 ? [2, 0, 2] : look < 0.65 ? [2.4, 0.1, 1.9] : [2.36, -0.7, 3.2];
    const tint = pick([[0x3f6f8f, 0x4a7f9f, 0x37637f], [0x4f7f7a, 0x5a8f88, 0x446f6c], [0x6a7f8f, 0x758b9b, 0x5d7080]]);
    for (let y = 5; y < h - 2; y += 3.4) {
      block(trim, f, o - (look < 0.65 ? 0.22 : 0.09), o, y - 0.75, y - (look < 0.65 ? 0.35 : 0.65), -hw, hw, slab, base); // gờ sàn
      for (let b = -hw + 0.6; b < hw - 2; b += gap) {
        const on = night && rng() < 0.4;
        if (on) litPane(s, side, o - 0.05, y + py, y + py + ph, b, b + pw); else panel(glass, f, side, o - 0.05, y + py, y + py + ph, b, b + pw, night ? 0x243447 : pick(tint));
      }
    }
    if (fins) for (let b = -hw; b < hw; b += gap) block(trim, f, o - 0.3, o, 4.2, h, b - 0.02, b + 0.22, slab, base * 0.95);
    if (rng() < 0.7) panel(glow, f, side, o - 0.3, h - 5, h - 5 + width * 0.2, -hw * 0.8, hw * 0.8, 0xffffff, theme.sign, shopUV(Math.floor(rng() * SHOP_COUNT)));
  };

  const tree = (kind: 'TreeTall' | 'TreeWide' | 'TreeFlame' | 'Palm', s: number, side: number, o: number, big = 1) => {
    const k = big * range(0.85, 1.15);
    props.add(kind, s, place(s, side, o, 0.1, 0, [k, k * range(0.92, 1.1), k], range(0, 6.28)), pick([0x5f9a40, 0x4f8d3a, 0x3f7d38, 0x7aa84a]));
  };

  const wire = (a: number[], b: number[], sag: number, s: number) => {
    const n = 5, pt = (t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const p = pt(i / n), q = pt((i + 1) / n);
      at(s).glow.add(p, q, [q[0], q[1] + 0.05, q[2]], [p[0], p[1] + 0.05, p[2]], 0x17171a);
    }
  };

  const banner = (s: number, name: (typeof BANNERS)[number], y = 6.2) => {
    const { lit, glow } = at(s), f = frameAt(track, s, 1);
    glow.add(f(-w, y, 0), f(w, y, 0), f(w, y + 1.8, 0), f(-w, y + 1.8, 0), 0xffffff, Math.max(0.9, theme.sign), bannerUV(name));
    for (const x of [-w - 0.3, w + 0.05]) block(lit, f, x, x + 0.25, 0, y + 2, -0.12, 0.12, 0xd8322a);
  };

  pave();
  for (const side of [-1, 1]) {
    let prev = 0;
    for (let s = 0; s < track.total - 10;) {
      const zone: Zone = track.segmentAt(s).zone;
      if (zone === 'bridge') { s += 5; prev = 0; continue; }
      if (zone === 'park') {
        prev = 0;
        tree(rng() < 0.3 ? 'TreeFlame' : 'TreeWide', s, side, edge + range(2.5, 5), 1.1);
        tree(rng() < 0.25 ? 'Palm' : 'TreeWide', s + 4, side, edge + range(9, 24), 1.5);
        if (rng() < 0.5) props.add('Bench', s, place(s, side, edge - 0.4, 0.12, 2));
        const step = range(7, 11);
        for (let b = 0; b < step - 2; b += 3.05) if (rng() < 0.85) props.add('Hedge', s + b, place(s + b, side, edge + 0.4, 0.05, 1.5), 0x5f9a40);
        for (let i = 0; i < 3; i++) { const b = range(0, step), k = range(0.8, 1.5); props.add(rng() < 0.4 ? 'BushRed' : 'Bush', s + b, place(s + b, side, edge + range(1.6, 7), 0.05, 0, [k, k, k], range(0, 6.28)), pick([0x5f9a40, 0x4f8d3a, 0x7aa84a])); }
        for (let i = 0; i < 14; i++) { const b = range(0, step), k = range(0.7, 1.4); props.add('Tuft', s + b, place(s + b, side, edge + 0.9 + 9 * rng() ** 1.5, 0.05, 0, [k, k, k], range(0, 6.28)), pick([0x8fc04e, 0x7fae4e, 0xa5c65a])); }
        s += step;
        continue;
      }
      const width = zone === 'tower' && rng() < 0.6 ? range(14, 22) : range(4, 5.8);
      if (track.segmentAt(s + width).zone === 'bridge') { s += 5; continue; }
      if (width > 10) { tower(s + width / 2, side, width - 1.5); prev = 0; } else prev = house(s + width / 2, side, width, zone === 'market', prev);
      if (rng() < 0.06) { s += 2.5; prev = 0; } // hẻm nhỏ giữa hai nhà
      s += width;
    }
    // cây xanh trên vỉa hè
    for (let s = 12; s < track.total; s += range(16, 34)) {
      const zone = track.segmentAt(s).zone;
      if (zone === 'houses' || zone === 'tower') tree(zone === 'tower' && rng() < 0.5 ? 'Palm' : 'TreeTall', s, side, w + 0.75);
    }
  }

  // cột điện, dây điện chằng chịt và đèn đường
  for (let s = 15; s < track.total - 32; s += 30) {
    const side = 1, f = frameAt(track, s, side), next = frameAt(track, s + 30, side), o = w + 0.45;
    const bridge = track.segmentAt(s).zone === 'bridge';
    props.add(bridge ? 'Lamp' : 'Pole', s, place(s, side, o, 0.1, 0));
    if (night) spill(s, side, w - 2, 9, 8, 0xffb765, 0.5);
    if (bridge) continue;
    for (let i = 0; i < 10; i++) {
      const y = i < 6 ? 7.6 : 6.93, z = o - 0.66 + (i % 6) * 0.264;
      wire(f(z, y, 0), next(z, track.segmentAt(s + 30).zone === 'bridge' ? 7.2 : y, 0), range(0.35, 1.3), s);
    }
    if (rng() < 0.7) wire(f(o, 7, 0), f(edge, range(4.6, 7), range(-6, 6)), 0.3, s);
    if (rng() < 0.3) wire(f(o, 7.2, 0), f(-edge, range(6, 8), range(-8, 8)), 0.8, s);
  }

  // lan can và mặt sông dưới cầu
  for (let s = 0; s < track.total; s += 5) {
    if (track.segmentAt(s).zone !== 'bridge') continue;
    for (const side of [-1, 1]) {
      const a = frameAt(track, s, side), b = frameAt(track, s + 5, side);
      at(s).lit.add(a(edge, 0.12, 0), b(edge, 0.12, 0), b(edge, -1.6, 0), a(edge, -1.6, 0), 0x9a978f);
      // nghiêng theo độ dốc để các đoạn nối liền nhau
      const m = place(s, side, edge, 0.12, 0), p = a(edge, 0.12, 0), q = b(edge, 0.12, 0), along = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).multiplyScalar(1 / 5);
      if (side > 0) along.negate(); // trục x của model chạy ngược chiều đường ở lề phải
      const out = new THREE.Vector3().setFromMatrixColumn(m, 2);
      m.makeBasis(along, new THREE.Vector3(0, 1, 0), out).setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
      props.add('Rail', s, m);
    }
  }
  let from = -1;
  for (let s = 0; s < track.total; s += 5) {
    const on = track.segmentAt(s).zone === 'bridge';
    if (on && from < 0) from = s;
    if (!on && from >= 0) {
      const f = frameAt(track, from, 1), len = s - from, y = -3;
      for (let b = 0; b < len; b += CHUNK) {
        const e = Math.min(len, b + CHUNK);
        at(from + b).water.add(f(-260, y, b), f(260, y, b), f(260, y, e), f(-260, y, e), night ? 0x1b2a4a : def.time === 'rain' ? 0x4c5a5e : 0x5f7f70, 1, [0, b / 14, 520 / 14, e / 14]);
      }
      from = -1;
    }
  }

  // khu chợ sáng treo lồng đèn đỏ ngang đường
  if (def.time === 'morning') for (let s = 60; s < track.total - 40; s += 24) {
    if (track.segmentAt(s).zone === 'market') for (const x of [-w + 1, 0, w - 1]) props.add('Lantern', s, place(s, 1, x, 7.6, 0, [1, 1, 1], Math.PI / 2));
  }

  banner(START_S + 1, 'XUẤT PHÁT');
  banner(track.finish, 'VỀ ĐÍCH');
  const texts = ['KHU PHỐ VĂN HÓA', 'CHÚC MỪNG NĂM MỚI', 'ĐỘI MŨ BẢO HIỂM NHÉ!'] as const;
  for (let s = START_S + 380, i = 0; s < track.finish - 200; s += 520, i++) {
    const zone = track.segmentAt(s).zone;
    if (zone !== 'bridge') banner(s, zone === 'market' ? 'CHỢ BÌNH AN' : texts[i % 3], 7);
  }

  const wet = def.time === 'rain';
  const standard = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, ...p });
  const bump = new THREE.Vector2(1, 1), flat = new THREE.Vector2(0.3, 0.3);
  const lit = standard({ roughness: wet ? 0.45 : 0.8 });
  // đường ướt: vũng nước là chỗ ảnh wet có giá trị thấp, bóng như gương
  const road = standard({ map: textures.road, normalMap: textures.road_n, normalScale: wet ? flat : bump, roughness: wet ? 0.5 : 0.9, roughnessMap: wet ? textures.wet : null });
  const walk = standard({ map: textures.walk, normalMap: textures.walk_n, normalScale: wet ? flat : bump, roughness: wet ? 0.4 : 0.9 });
  const grass = standard({ map: textures.grass, normalMap: textures.grass_n, roughness: wet ? 0.6 : 0.95 });
  const wall = standard({ map: textures.wall, normalMap: textures.wall_n, roughness: 0.9 });
  // kính phản chiếu ảnh trời, hơi gợn để ô này khác ô kia
  const glass = standard({ normalMap: textures.wall_n, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.12, metalness: 0.65 });
  const water = standard({ normalMap: textures.road_n, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.12, metalness: 0.1 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, map: signAtlas(), side: THREE.DoubleSide });
  const spillMat = additive({ map: falloff(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const group = new THREE.Group(), trims: THREE.Mesh[] = [];
  for (const [i, c] of chunks.entries()) {
    const trim = c.trim.mesh(lit, false);
    trim.userData.chunk = i;
    trims.push(trim);
    group.add(c.lit.mesh(lit, false, true), trim, c.wall.mesh(wall, true, true), c.road.mesh(road, true), c.walk.mesh(walk, true), c.glass.mesh(glass, true), c.glow.mesh(glow, true));
    if (c.grass.pos.length) group.add(c.grass.mesh(grass, true));
    if (c.spill.pos.length) { const m = c.spill.mesh(spillMat, true); m.userData.chunk = i; trims.push(m); group.add(m); }
    if (c.water.pos.length) group.add(c.water.mesh(water, true));
  }
  return { group, props, trims };
}

let grid: THREE.CanvasTexture | undefined;
/** Lưới cửa sổ mờ cho nhà ở chân trời. */
function windowGrid() {
  if (grid) return grid;
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = 64;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#c4cad2';
  for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) g.fillRect(x * 21.3 + 4, y * 32 + 8, 13, 17);
  grid = new THREE.CanvasTexture(c);
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping;
  grid.anisotropy = 4;
  grid.colorSpace = THREE.SRGBColorSpace;
  return grid;
}

/** Hình bóng thành phố ở chân trời, đi theo camera. */
export function buildSkyline(def: RaceDef): THREE.Mesh {
  const theme = THEMES[def.time], rng = makeRng(99), q = new Quads();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2, r = 620, wd = 18 + rng() * 30, h = 25 + rng() ** 3 * 150;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, tx = -Math.sin(a) * wd, tz = Math.cos(a) * wd;
    // càng gần chân trời càng chìm vào sương; vài tòa có thêm tầng thu nhỏ trên đỉnh
    const k = 0.84 + rng() * 0.14, tile = (w0: number, y0: number, y1: number): UV => [-w0 / 9, y0 / 7, w0 / 9, y1 / 7];
    const tier = (w0: number, y0: number, y1: number) => { const r0 = w0 / wd; q.add([x - tx * r0, y0, z - tz * r0], [x + tx * r0, y0, z + tz * r0], [x + tx * r0, y1, z + tz * r0], [x - tx * r0, y1, z - tz * r0], theme.skyline, y0 < 0 ? 1.12 : k, tile(w0, y0, y1), k); };
    tier(wd * 0.85, -30, h);
    if (rng() < 0.45) { tier(wd * 0.55, h, h * 1.18); if (h > 70) tier(1.2, h * 1.18, h * 1.4); }
    if (def.time !== 'morning') for (let k = 0; k < (def.time === 'night' ? 16 : 7); k++) {
      const t = rng() * 1.2 - 0.6, y = rng() * h * 0.9, d = 0.995;
      q.add([(x + tx * t) * d, y, (z + tz * t) * d], [(x + tx * (t + 0.06)) * d, y, (z + tz * (t + 0.06)) * d], [(x + tx * (t + 0.06)) * d, y + 2.5, (z + tz * (t + 0.06)) * d], [(x + tx * t) * d, y + 2.5, (z + tz * t) * d], def.time === 'night' ? NEON[k % 5] : 0xffd890, def.time === 'night' ? 0.35 + (k % 3) * 0.2 : 0.7);
    }
  }
  const m = q.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, map: windowGrid(), fog: false, side: THREE.DoubleSide }), true);
  m.frustumCulled = false;
  return m;
}
