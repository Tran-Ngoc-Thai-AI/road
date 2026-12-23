import { describe, expect, test } from 'vitest';
import { HAZARDS, RACES } from '../src/data';
import { makeHazards } from '../src/sim/ai';
import { makeRng } from '../src/sim/rng';
import { Track } from '../src/sim/track';

describe.each(RACES)('vật cản ở $name', (def) => {
  const track = new Track(def);
  test('luôn còn lối đi rộng ít nhất 3 m trên lòng đường, với 50 seed', () => {
    for (let seed = 0; seed < 50; seed++) {
      const solid = makeHazards(track, makeRng(seed)).filter((h) => h.type !== 'pothole');
      for (const h of solid) {
        const near = solid.filter((o) => Math.abs(o.s - h.s) < 12).map((o) => [o.x - HAZARDS[o.type].wid / 2, o.x + HAZARDS[o.type].wid / 2]).sort((a, b) => a[0] - b[0]);
        let edge = -track.halfWidth, gap = 0;
        for (const [l, r] of near) { gap = Math.max(gap, Math.min(l, track.halfWidth) - edge); edge = Math.max(edge, r); }
        gap = Math.max(gap, track.halfWidth - edge);
        expect(gap).toBeGreaterThan(3);
      }
    }
  });
  test('không có gì chắn ở vạch xuất phát và trên cầu không có hàng quán', () => {
    for (const h of makeHazards(track, makeRng(1))) {
      if (Math.abs(h.x) < track.halfWidth) expect(h.s).toBeGreaterThan(150);
      if (h.type !== 'pothole') expect(track.segmentAt(h.s).zone).not.toBe('bridge');
    }
  });
});
