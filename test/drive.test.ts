import { describe, expect, test } from 'vitest';
import { BIKES, RACES } from '../src/data';
import { createRace, NO_INPUT, stepRace } from '../src/sim/race';
import { Track } from '../src/sim/track';

// đường trống: ở đây chỉ kiểm tra cách xe chạy
const empty = (i = 0) => {
  const st = createRace(RACES[i], BIKES[0], 1);
  st.vehicles = []; st.hazards = []; st.rivals = []; st.time = 0;
  return st;
};
const run = (n: number, input: Partial<typeof NO_INPUT>, st = empty()) => {
  for (let i = 0; i < n; i++) stepRace(st, { ...NO_INPUT, ...input });
  return st;
};

test('tăng tốc tới gần tốc độ tối đa và không vượt', () => {
  const v = run(60 * 9, { gas: true }).player.v;
  expect(v).toBeGreaterThan(BIKES[0].vmax * 0.95);
  expect(v).toBeLessThanOrEqual(BIKES[0].vmax);
});

test('phanh dừng hẳn, không chạy lùi', () => {
  const st = run(300, { gas: true });
  run(60 * 5, { brake: true }, st);
  expect(st.player.v).toBe(0);
  const s = st.player.s;
  run(60, { brake: true }, st);
  expect(st.player.s).toBe(s);
});

test('giữ lái phải thì sang phải và bị chặn ở mép vỉa hè', () => {
  const st = run(300, { gas: true, steer: 1 });
  expect(st.player.x).toBeGreaterThan(st.track.halfWidth);
  expect(st.player.x).toBeLessThanOrEqual(st.track.halfWidth + 3.5);
});

test('vào cua phải mà không lái thì văng sang trái', () => {
  const st = empty(2);
  st.player.s = st.player.ps = 60 + 420; st.player.v = 30; st.player.x = 0;
  run(60, { gas: true }, st);
  expect(st.player.x).toBeLessThan(-1);
});

describe.each(RACES)('tuyến $name', (def) => {
  const track = new Track(def);
  test('liền mạch, không gãy khúc', () => {
    for (let s = 0; s < track.total - 1; s += 1) {
      const a = track.at(s), b = track.at(s + 1);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeCloseTo(1, 1);
      expect(Math.abs(b.heading - a.heading)).toBeLessThan(0.02);
    }
  });
  test('không tự cắt qua chính nó', () => {
    const pts = Array.from({ length: Math.floor(track.total / 20) }, (_, i) => track.at(i * 20));
    let min = Infinity;
    for (let i = 0; i < pts.length; i++) for (let j = i + 10; j < pts.length; j++) min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z));
    expect(min).toBeGreaterThan(70);
  });
});

test('độ dài các chặng đúng 3, 4 và 5 km', () => {
  expect(RACES.map((r) => new Track(r).length)).toEqual([3000, 4000, 5000]);
});
