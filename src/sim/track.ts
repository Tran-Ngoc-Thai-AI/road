import { type RaceDef, type Segment, START_S } from '../data';

const STEP = 2;
const RUNOUT = 500;

export type TrackPoint = { x: number; y: number; z: number; heading: number; grade: number; curve: number };

/** Tuyến đường: tim đường lấy mẫu mỗi 2 m. s tính từ START_S (vạch xuất phát) đến finish. */
export class Track {
  readonly length: number;
  readonly finish: number;
  readonly total: number;
  readonly halfWidth: number;
  private pts: TrackPoint[] = [];
  private segs: { from: number; to: number; seg: Segment }[] = [];

  constructor(def: RaceDef) {
    this.halfWidth = def.halfWidth;
    this.length = def.segments.reduce((a, s) => a + s.len, 0);
    this.finish = START_S + this.length;
    this.total = this.finish + RUNOUT;
    let from = 0;
    const all = [{ ...def.segments[0], len: START_S, curve: 0, grade: 0 }, ...def.segments,
      { ...def.segments.at(-1)!, len: RUNOUT + STEP, curve: 0, grade: 0 }];
    for (const seg of all) { this.segs.push({ from, to: from + seg.len, seg }); from += seg.len; }

    let x = 0, y = 0, z = 0, heading = 0, curve = 0, grade = 0;
    for (let s = 0; s <= this.total + STEP; s += STEP) {
      this.pts.push({ x, y, z, heading, grade, curve });
      const seg = this.segmentAt(s);
      // làm mượt để vào cua và lên dốc không bị gãy khúc
      curve += (seg.curve - curve) * 0.08;
      grade += ((seg.grade ?? 0) - grade) * 0.12;
      heading += curve * STEP;
      x += Math.sin(heading) * STEP;
      z -= Math.cos(heading) * STEP;
      y += grade * STEP;
    }
  }

  segmentAt(s: number): Segment {
    return (this.segs.find((g) => s < g.to) ?? this.segs.at(-1)!).seg;
  }

  at(s: number): TrackPoint {
    const f = Math.min(Math.max(s / STEP, 0), this.pts.length - 1.001);
    const i = Math.floor(f), t = f - i, a = this.pts[i], b = this.pts[i + 1];
    const mix = (p: number, q: number) => p + (q - p) * t;
    return {
      x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z),
      heading: mix(a.heading, b.heading), grade: mix(a.grade, b.grade), curve: mix(a.curve, b.curve),
    };
  }

  /** Đổi (s, x lệch ngang, dương là bên phải) sang tọa độ 3D. */
  world(s: number, lateral: number): TrackPoint {
    const p = this.at(s);
    p.x += Math.cos(p.heading) * lateral;
    p.z += Math.sin(p.heading) * lateral;
    return p;
  }
}
