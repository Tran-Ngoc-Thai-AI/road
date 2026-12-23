import * as THREE from 'three';
import { type RaceDef, SIDEWALK, START_S, type Zone } from '../data';
import { makeRng } from '../sim/rng';
import type { Track } from '../sim/track';
import { textures } from './assets';
import { bannerUV, type BANNERS, SHOP_COUNT, shopUV, signAtlas, type UV, WHITE_UV } from './signs';

/** Màu trời, sương và ánh sáng theo thời điểm trong ngày. */
export const THEMES = {
  morning: { top: '#4f9fe0', horizon: 0xf3dcb4, near: 90, far: 330, hemi: 0.5, env: 0.75, ground: 0x8a7458, sun: 3.6, sunColor: 0xffe2b0, road: 0x56555a, sign: 0.95, lit: 0, skyline: 0xd4c3a8 },
  rain: { top: '#4d5a68', horizon: 0x8d9aa5, near: 40, far: 260, hemi: 0.6, env: 1, ground: 0x4c5560, sun: 0.8, sunColor: 0xcfe0f0, road: 0x3b4048, sign: 0.85, lit: 0.35, skyline: 0x7c8995 },
  night: { top: '#070a1e', horizon: 0x2a2147, near: 60, far: 300, hemi: 1.5, env: 1.3, ground: 0x2a2440, sun: 0.5, sunColor: 0x8fa0ff, road: 0x4a4752, sign: 1.25, lit: 0.6, skyline: 0x1c1735 },
} as const;

const CHUNK = 100;
/** một ảnh texture phủ bao nhiêu mét */
const TILE = { road: 8, walk: 2.4, wall: 4.5 };
const WALLS = [0xf2d9a0, 0xe9b98a, 0xa9cfc4, 0xf3ead6, 0xd98f77, 0xbcd3e8, 0xf0c95c, 0xc8d8a8, 0xe7c3c9, 0xd8d2c4, 0x8fbcae];
const GATES = [0x7c8b94, 0x4a5a66, 0x3f3a38, 0x9aa7a0, 0x57473c];
const AWNINGS = [0xc8342b, 0x2f6fd0, 0x2f8a5a, 0xe8902e, 0xe9e2cf];
const NEON = [0xffe2a0, 0xffd27a, 0xcfe8ff, 0xffb6dd, 0xa8ffe9];

const colorCache = new Map<number, [number, number, number]>();
const rgb = (hex: number) => {
  let c = colorCache.get(hex);
  if (!c) colorCache.set(hex, (c = new THREE.Color(hex).toArray() as [number, number, number]));
  return c;
};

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
function block(q: Quads, f: Frame, o0: number, o1: number, y0: number, y1: number, b0: number, b1: number, hex: number, shade = 1, from?: number) {
  const uv = (u0: number, v0: number, u1: number, v1: number): UV => (from === undefined ? WHITE_UV : [(u0 + from) / TILE.wall, v0 / TILE.wall, (u1 + from) / TILE.wall, v1 / TILE.wall]);
  q.add(f(o0, y0, b0), f(o0, y0, b1), f(o0, y1, b1), f(o0, y1, b0), hex, shade, uv(b0, y0, b1, y1));
  q.add(f(o0, y0, b0), f(o1, y0, b0), f(o1, y1, b0), f(o0, y1, b0), hex, shade, uv(o0, y0, o1, y1));
  q.add(f(o0, y0, b1), f(o1, y0, b1), f(o1, y1, b1), f(o0, y1, b1), hex, shade, uv(o0, y0, o1, y1));
  q.add(f(o0, y1, b0), f(o0, y1, b1), f(o1, y1, b1), f(o1, y1, b0), hex, shade, uv(b0, o0, b1, o1));
}

/** Tấm phẳng quay ra đường. Chữ luôn đọc xuôi từ phía lòng đường. */
function panel(q: Quads, f: Frame, side: number, o: number, y0: number, y1: number, b0: number, b1: number, hex: number, shade = 1, uv?: UV) {
  const [l, r] = side > 0 ? [b1, b0] : [b0, b1];
  q.add(f(o, y0, l), f(o, y0, r), f(o, y1, r), f(o, y1, l), hex, shade, uv);
}

export function buildCity(def: RaceDef, track: Track): THREE.Group {
  const theme = THEMES[def.time], rng = makeRng(def.id.length * 7919 + 17);
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)];
  const range = (a: number, b: number) => a + (b - a) * rng();
  const night = def.time === 'night';
  const w = track.halfWidth, edge = w + SIDEWALK;
  const chunks = Array.from({ length: Math.ceil(track.total / CHUNK) }, () => ({ lit: new Quads(), road: new Quads(), walk: new Quads(), wall: new Quads(), glow: new Quads() }));
  const at = (s: number) => chunks[Math.min(chunks.length - 1, Math.max(0, Math.floor(s / CHUNK)))];

  /** Đèn đường cách nhau 30 m, giả ánh sáng bằng màu mặt đường. */
  const lamp = (s: number) => (night ? 0.55 + 1.5 * Math.exp(-(((s % 30) - 15) ** 2) / 45) : 1);

  const strip = (kind: 'lit' | 'road' | 'walk', s: number, len: number, x0: number, x1: number, y: number, hex: number, shade = 1, y1 = y) => {
    const l0 = lamp(s), l1 = lamp(s + len);
    const a = frameAt(track, s, 1), b = frameAt(track, s + len, 1), t = kind === 'lit' ? 1 : TILE[kind];
    at(s)[kind].add(a(x0, y, 0), a(x1, y1, 0), b(x1, y1, 0), b(x0, y, 0), hex, shade * l0, [x0 / t, s / t, (x1 + y1 - y) / t, (s + len) / t], shade * l1);
  };

  const pave = () => {
    for (let s = 0; s < track.total; s += 5) {
      const zone = track.segmentAt(s).zone, patch = 0.94 + rng() * 0.1;
      strip('road', s, 5, -w, w, 0, theme.road, patch);
      if (s % 10 === 0) for (const x of [-0.12, 0.12]) strip('road', s, 6, x - 0.06, x + 0.06, 0.02, 0xf2c94c);
      if (s % 10 === 0) for (const x of [-w / 2, w / 2]) strip('road', s, 3, x - 0.06, x + 0.06, 0.02, 0xe8e8e8);
      for (const k of [-1, 1]) {
        strip('walk', s, 5, k * w, k * w, 0, 0xc9c2b4, 1, 0.12);
        strip('walk', s, 5, k * w, k * edge, 0.12, zone === 'bridge' ? 0x8f8c88 : s % 10 ? 0xb39a86 : 0xa88d79);
        if (zone !== 'bridge') strip('lit', s, 5, k * edge, k * 75, 0.05, zone === 'park' ? 0x5f9a48 : 0x8d8474);
      }
      if (s % 250 === 100 && zone !== 'bridge') for (let x = -w + 0.6; x < w - 0.5; x += 1.1) strip('road', s, 3, x, x + 0.6, 0.025, 0xf0f0f0);
    }
  };

  const house = (s: number, side: number, width: number, market: boolean) => {
    const { lit, wall: walls, glow } = at(s), f = frameAt(track, s, side), hw = width / 2;
    const floors = 1 + Math.floor(rng() * 4.4), fh = 3.3, o = edge + (rng() < 0.3 ? 0.5 : 0), h = 0.3 + (floors + (rng() < 0.4 ? 1 : 0.4)) * fh;
    const wall = pick(WALLS), base = night ? 0.8 : 1;
    block(walls, f, o, o + 11, 0, h, -hw, hw, wall, base * range(0.95, 1.12), s);
    // tầng trệt là cửa hàng
    const open = rng() < (night ? 0.7 : 0.8);
    if (open) panel(night ? glow : lit, f, side, o - 0.03, 0.12, 2.7, -hw + 0.3, hw - 0.3, night ? pick(NEON) : 0x3b3230, night ? 0.75 : 1);
    else panel(lit, f, side, o - 0.03, 0.12, 2.8, -hw + 0.3, hw - 0.3, pick(GATES));
    if (open) block(lit, f, o - 0.35, o, 0.12, 0.9, -hw + 0.5, -hw + 0.5 + width * 0.4, pick(AWNINGS), 0.8);
    if (open || rng() < 0.6) {
      panel(glow, f, side, o - 0.12, 2.95, 4.15, -hw + 0.12, hw - 0.12, 0xffffff, theme.sign, shopUV(Math.floor(rng() * SHOP_COUNT)));
      // biển vẫy nhô ra đường
      if (rng() < 0.45) {
        const uv = shopUV(Math.floor(rng() * SHOP_COUNT)), y = range(4.6, 6);
        const [oa, ob] = side > 0 ? [o - 2.1, o] : [o, o - 2.1];
        glow.add(f(oa, y, hw - 0.3), f(ob, y, hw - 0.3), f(ob, y + 0.62, hw - 0.3), f(oa, y + 0.62, hw - 0.3), 0xffffff, theme.sign, uv);
      }
    }
    if (market || rng() < 0.35) {
      const c = pick(AWNINGS), y = 2.85, out = o - range(1.2, 2.2);
      lit.add(f(o, y, -hw), f(o, y, hw), f(out, y - 0.5, hw), f(out, y - 0.5, -hw), c);
    }
    for (let i = 1; i <= floors; i++) {
      const y = 0.9 + i * fh, balcony = rng() < 0.55;
      if (y + 1.6 > h) break;
      for (const k of [-1, 1]) {
        const on = rng() < theme.lit, c = k * width * 0.23, ww = width * 0.17;
        panel(on ? glow : lit, f, side, o - 0.04, y, y + 1.6, c - ww, c + ww, on ? pick(NEON) : 0x34495a, on && night ? 1.3 : 1);
      }
      if (balcony) {
        block(lit, f, o - 0.8, o, y - 0.65, y - 0.5, -hw + 0.2, hw - 0.2, 0xe8e2d4, base);
        panel(lit, f, side, o - 0.8, y - 0.5, y + 0.25, -hw + 0.2, hw - 0.2, pick([0x5d6b70, 0x2f6b58, 0xe8e2d4]), base);
        if (rng() < 0.6) block(lit, f, o - 0.7, o - 0.4, y - 0.5, y + 0.55, -hw + 0.4, hw - 1.6, 0x4b8a3c, base);
      } else if (rng() < 0.5) block(lit, f, o - 0.4, o, y - 0.5, y, hw - 1.2, hw - 0.4, 0xdadada, base); // cục nóng máy lạnh
    }
    if (rng() < 0.6) { block(lit, f, o + 1, o + 2.4, h, h + 0.6, -0.9, 0.9, 0x6b6b6b); block(lit, f, o + 1, o + 2.3, h + 0.6, h + 1.7, -0.9, 0.9, 0xcfd6da); } // bồn nước
    else lit.add(f(o - 0.4, h, -hw), f(o - 0.4, h, hw), f(o + 11, h + 1.8, hw), f(o + 11, h + 1.8, -hw), pick([0xa5452f, 0x7d8a92, 0x3f7f9a]), base);
  };

  const tower = (s: number, side: number, width: number) => {
    const { lit, wall, glow } = at(s), f = frameAt(track, s, side), hw = width / 2, h = range(26, 62), o = edge + 1.5;
    const tone = pick([0x6f8fa8, 0x8a9aa5, 0xb8b2a4, 0x54708a, 0xa8b8bd]);
    block(wall, f, o, o + 16, 0, h, -hw, hw, tone, night ? 0.8 : 1.1, s);
    block(lit, f, o - 1.2, o, 3.6, 4.1, -hw + 1, hw - 1, 0xe8e2d4);
    const bays = Math.round(width / 5), bay = (width - 1.2) / bays;
    for (let i = 0; i < bays; i++) {
      const b = -hw + 0.6 + i * bay;
      panel(night ? glow : lit, f, side, o - 0.05, 0.12, 2.5, b + 0.2, b + bay - 0.2, night ? pick(NEON) : 0x2e3f4c, night ? 0.7 : 1);
      panel(glow, f, side, o - 0.1, 2.6, 3.5, b + 0.1, b + bay - 0.1, 0xffffff, theme.sign, shopUV(Math.floor(rng() * SHOP_COUNT)));
    }
    // dải neon chạy dọc mép nhà
    if (night) for (const k of [-1, 1]) panel(glow, f, side, o - 0.08, 4.2, h, k * hw - 0.12, k * hw + 0.12, pick([0xff3d8b, 0x2de2ff, 0xffd23d, 0x9b5bff]), 4);
    for (let y = 5; y < h - 2; y += 3.4) {
      if (!night) { panel(lit, f, side, o - 0.05, y, y + 2, -hw + 0.6, hw - 0.6, 0x2e4a60); continue; }
      for (let b = -hw + 0.6; b < hw - 2; b += 2.4) {
        const on = rng() < 0.4;
        panel(on ? glow : lit, f, side, o - 0.05, y, y + 2, b, b + 2, on ? pick(NEON) : 0x243447, on ? 1.2 : 1);
      }
    }
    if (rng() < 0.7) panel(glow, f, side, o - 0.3, h - 5, h - 5 + width * 0.2, -hw * 0.8, hw * 0.8, 0xffffff, theme.sign, shopUV(Math.floor(rng() * SHOP_COUNT)));
  };

  const tree = (s: number, side: number, o: number, big = 1) => {
    const { lit } = at(s), f = frameAt(track, s, side), h = range(3.2, 5) * big, r = range(1.5, 2.3) * big, green = pick([0x3f7d38, 0x4f9440, 0x2f6b3a, 0x6aa046]);
    block(lit, f, o - 0.16, o + 0.16, 0, h, -0.16, 0.16, 0x6b4f38);
    const n = 6, top = f(o, h + r * 1.5, 0), low = f(o, h - r * 0.5, 0);
    for (let i = 0; i < n; i++) {
      const p = (k: number) => f(o + Math.cos((k / n) * Math.PI * 2) * r, h + r * 0.35, Math.sin((k / n) * Math.PI * 2) * r);
      lit.add(p(i), p(i + 1), top, top, green, night ? 0.6 : 1);
      lit.add(p(i), p(i + 1), low, low, green, night ? 0.4 : 0.65);
    }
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
    for (let s = 0; s < track.total - 10;) {
      const zone: Zone = track.segmentAt(s).zone;
      if (zone === 'bridge') { s += 5; continue; }
      if (zone === 'park') { tree(s, side, edge + range(1, 5), 1.3); tree(s + 3, side, edge + range(8, 22), 1.7); s += range(5, 9); continue; }
      const width = zone === 'tower' && rng() < 0.6 ? range(14, 22) : range(4, 5.8);
      if (track.segmentAt(s + width).zone === 'bridge') { s += 5; continue; }
      if (width > 10) tower(s + width / 2, side, width - 1.5); else house(s + width / 2, side, width, zone === 'market');
      s += width + (rng() < 0.06 ? 2.5 : 0);
    }
    // cây xanh trên vỉa hè
    for (let s = 12; s < track.total; s += range(16, 34)) {
      const zone = track.segmentAt(s).zone;
      if (zone === 'houses' || zone === 'tower') tree(s, side, w + 0.8, 0.95);
    }
  }

  // cột điện, dây điện chằng chịt và đèn đường
  for (let s = 15; s < track.total - 32; s += 30) {
    const side = 1, { lit, glow } = at(s), f = frameAt(track, s, side), next = frameAt(track, s + 30, side), o = w + 0.45;
    const bridge = track.segmentAt(s).zone === 'bridge';
    block(lit, f, o - 0.12, o + 0.12, 0, 8.6, -0.12, 0.12, 0xa8a59c, night ? 0.7 : 1);
    block(lit, f, o - 2.2, o, 8.3, 8.42, -0.06, 0.06, 0x7d8488);
    block(glow, f, o - 2.4, o - 1.6, 8.14, 8.28, -0.18, 0.18, night ? 0xffe0a0 : 0xe8e8e8, night ? 6 : 0.8);
    if (bridge) continue;
    block(lit, f, o - 0.7, o + 0.7, 7.3, 7.42, -0.05, 0.05, 0x5f5a52);
    for (let i = 0; i < 7; i++) wire(f(o - 0.65 + i * 0.21, 7.45 - (i % 3) * 0.35, 0), next(o - 0.65 + i * 0.21, 7.45 - ((i + 1) % 3) * 0.35, 0), range(0.4, 1.3), s);
    if (rng() < 0.6) block(lit, f, o - 0.3, o + 0.3, 5.9, 6.6, -0.35, 0.35, 0x1d1d20); // búi dây
    if (rng() < 0.7) wire(f(o, 7, 0), f(edge, range(4, 7), range(-6, 6)), 0.3, s);
    if (rng() < 0.3) wire(f(o, 7.2, 0), f(-edge, range(6, 8), range(-8, 8)), 0.8, s);
  }

  // lan can và mặt sông dưới cầu
  for (let s = 0; s < track.total; s += 5) {
    if (track.segmentAt(s).zone !== 'bridge') continue;
    for (const side of [-1, 1]) {
      const a = frameAt(track, s, side), b = frameAt(track, s + 5, side), q = at(s).lit;
      for (const y of [0.55, 1.05]) q.add(a(edge, y, 0), b(edge, y, 0), b(edge, y + 0.12, 0), a(edge, y + 0.12, 0), 0x3f8fb0);
      q.add(a(edge, 0.12, 0), b(edge, 0.12, 0), b(edge, -1.6, 0), a(edge, -1.6, 0), 0x9a978f);
      block(q, a, edge - 0.08, edge + 0.08, 0, 1.2, -0.08, 0.08, 0xe8e2d4);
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
        at(from + b).lit.add(f(-260, y, b), f(260, y, b), f(260, y, e), f(-260, y, e), night ? 0x1b2a4a : def.time === 'rain' ? 0x66757a : 0x7a9a86);
      }
      from = -1;
    }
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
  const wall = standard({ map: textures.wall, normalMap: textures.wall_n, roughness: 0.9 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, map: signAtlas(), side: THREE.DoubleSide });
  const group = new THREE.Group();
  for (const c of chunks) {
    group.add(c.lit.mesh(lit, false, true), c.wall.mesh(wall, true, true), c.road.mesh(road, true), c.walk.mesh(walk, true), c.glow.mesh(glow, true));
  }
  return group;
}

/** Hình bóng thành phố ở chân trời, đi theo camera. */
export function buildSkyline(def: RaceDef): THREE.Mesh {
  const theme = THEMES[def.time], rng = makeRng(99), q = new Quads();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2, r = 620, wd = 18 + rng() * 30, h = 25 + rng() ** 3 * 150;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, tx = -Math.sin(a) * wd, tz = Math.cos(a) * wd;
    q.add([x - tx, -30, z - tz], [x + tx, -30, z + tz], [x + tx * 0.8, h, z + tz * 0.8], [x - tx * 0.8, h, z - tz * 0.8], theme.skyline, 0.92 + rng() * 0.12);
    if (def.time !== 'morning') for (let k = 0; k < 7; k++) {
      const t = rng() * 1.2 - 0.6, y = rng() * h * 0.9, d = 0.995;
      q.add([(x + tx * t) * d, y, (z + tz * t) * d], [(x + tx * (t + 0.06)) * d, y, (z + tz * (t + 0.06)) * d], [(x + tx * (t + 0.06)) * d, y + 2.5, (z + tz * (t + 0.06)) * d], [(x + tx * t) * d, y + 2.5, (z + tz * t) * d], 0xffd890, 0.7);
    }
  }
  const m = q.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), false);
  m.frustumCulled = false;
  return m;
}
