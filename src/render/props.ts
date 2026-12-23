import * as THREE from 'three';
import { MODEL, SHADOW_ONLY } from './assets';
import { bike, dress, type Piece } from './models';

const one = (name: string): Piece[] => [[name, 0, 0, 0]];
type Kind = { pieces: Piece[]; near?: number; reach?: number; flat?: boolean };
/**
 * near: xa hơn mức này (m, ở mức Cao) thì dùng model nhẹ, bỏ trống là theo mức chung. reach: còn vẽ tới đâu, bỏ trống là hết tầm nhìn.
 * flat: không đổ bóng, dành cho đồ nhỏ hoặc nằm trong nhà.
 */
const KINDS = {
  TreeTall: { pieces: one('TreeTall'), near: 45 }, TreeWide: { pieces: one('TreeWide'), near: 40 }, TreeFlame: { pieces: one('TreeFlame'), near: 25 }, Palm: { pieces: one('Palm'), near: 40 },
  Bush: { pieces: one('Bush'), near: 25, reach: 130 }, BushRed: { pieces: one('BushRed'), near: 25, reach: 130 }, Hedge: { pieces: one('Hedge'), near: 22, reach: 200 }, Tuft: { pieces: one('Tuft'), near: 18, reach: 70, flat: true },
  Pole: { pieces: one('Pole') }, Lamp: { pieces: one('Lamp') }, Rail: { pieces: one('Rail') },
  BalconyIron: { pieces: one('BalconyIron'), near: 20, reach: 170 }, BalconyStone: { pieces: one('BalconyStone'), near: 20, reach: 170 },
  Tank: { pieces: one('Tank'), reach: 200 }, Antenna: { pieces: one('Antenna'), reach: 120, flat: true },
  AC: { pieces: one('AC'), near: 20, reach: 110, flat: true }, Cage: { pieces: one('Cage'), near: 20, reach: 110, flat: true }, Shutters: { pieces: one('Shutters'), reach: 130, flat: true },
  ShopGoods: { pieces: one('ShopGoods'), near: 20, reach: 100, flat: true }, ShopFood: { pieces: one('ShopFood'), near: 20, reach: 100, flat: true }, ShopCloth: { pieces: one('ShopCloth'), near: 20, reach: 100, flat: true },
  Lantern: { pieces: one('Lantern'), near: 25, reach: 180, flat: true }, Bench: { pieces: one('Bench'), reach: 90 }, Bin: { pieces: one('Bin'), reach: 90 }, Planter: { pieces: one('Planter'), near: 18, reach: 90, flat: true },
  BikeCub: { pieces: bike('Cub'), near: 14, reach: 75 }, BikeSo: { pieces: bike('So'), near: 14, reach: 75 },
} satisfies Record<string, Kind>;
export type PropKind = keyof typeof KINDS;

/** HIGH_NEAR trùng với mức Cao trong view.ts */
const BEHIND = 9, VIEW = 330, HIGH_NEAR = 32;
type Placed = { s: number; m: THREE.Matrix4; color: THREE.Color };
type Row = { s: number[]; mats: Float32Array; cols: Float32Array; near: THREE.InstancedMesh; far: THREE.InstancedMesh; shade?: THREE.InstancedMesh; split: number; reach: number };

/** Vị trí phần tử đầu tiên có giá trị từ x trở lên. */
export function lowerBound(xs: number[], x: number) {
  let a = 0, b = xs.length;
  while (a < b) { const m = (a + b) >> 1; if (xs[m] < x) a = m + 1; else b = m; }
  return a;
}

/**
 * Đồ đạc đứng yên trên phố. Mỗi loại được xếp theo quãng đường, nên phần cần vẽ luôn là một đoạn liền trong mảng:
 * chỉ chép đoạn đó vào lưới gần (chi tiết, có bóng) và lưới xa.
 */
export class Props {
  readonly placed: Partial<Record<PropKind, Placed[]>> = {};
  readonly group = new THREE.Group();
  private rows: Row[] = [];
  private at = Infinity;
  /** Mức Thấp không có bóng đổ nên bỏ được đồ nằm ngoài khung hình, sát sau lưng người chơi. */
  private behind = BEHIND;

  add(kind: PropKind, s: number, m: THREE.Matrix4, color = 0xffffff) {
    (this.placed[kind] ??= []).push({ s, m, color: new THREE.Color(color) });
  }

  /** near: mức chung (m) của chất lượng đồ họa đang chọn. */
  build(near: number) {
    if (near < HIGH_NEAR) this.behind = 2;
    for (const [kind, list] of Object.entries(this.placed) as [PropKind, Placed[]][]) {
      list.sort((a, b) => a.s - b.s);
      const s = list.map((p) => p.s), mats = new Float32Array(list.length * 16), cols = new Float32Array(list.length * 3);
      list.forEach((p, i) => { p.m.toArray(mats, i * 16); p.color.toArray(cols, i * 3); });
      const { pieces, reach = VIEW, flat, near: own = HIGH_NEAR }: Kind = KINDS[kind], max = Math.max(...s.map((x, i) => lowerBound(s, x + BEHIND + reach) - i));
      const mesh = (far: boolean, shade = false) => {
        const im = new THREE.InstancedMesh(dress(pieces, {}, far), shade ? SHADOW_ONLY : MODEL, max);
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
        im.frustumCulled = false;
        im.castShadow = shade;
        im.receiveShadow = !shade;
        this.group.add(im);
        return im;
      };
      this.rows.push({ s, mats, cols, near: mesh(false), far: mesh(true), shade: flat ? undefined : mesh(true, true), split: (own * near) / HIGH_NEAR, reach: near < HIGH_NEAR ? reach * 0.5 : reach });
    }
  }

  update(s: number) {
    if (Math.abs(s - this.at) < 1.5) return;
    this.at = s;
    for (const r of this.rows) {
      const a = lowerBound(r.s, s - this.behind), b = lowerBound(r.s, s + r.split), c = lowerBound(r.s, s + r.reach);
      for (const [im, from, to] of [[r.near, a, b], [r.shade, a, b], [r.far, b, c]] as const) {
        if (!im) continue;
        im.count = to - from;
        im.instanceMatrix.array.set(r.mats.subarray(from * 16, to * 16));
        im.instanceColor!.array.set(r.cols.subarray(from * 3, to * 3));
        im.instanceMatrix.needsUpdate = im.instanceColor!.needsUpdate = true;
      }
    }
  }
}
