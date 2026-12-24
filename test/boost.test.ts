import { expect, test } from 'vitest';
import { BIKES, BOOST, DT, RACES, STYLE, VEHICLES } from '../src/data';
import type { Vehicle } from '../src/sim/ai';
import { crash, createRace, type Input, NO_INPUT, stepRace } from '../src/sim/race';

const TOUCH = (VEHICLES.moto.wid + 0.7) / 2;
/** Đường thẳng, người chơi ở x=2; gap là khoảng hở ngang tới một xe máy phía trước. */
function road(gap: number | null = null, v = 25, other = 8) {
  const st = createRace(RACES[0], BIKES[0], 1);
  st.hazards = []; st.rivals = []; st.cops = []; st.time = 0;
  Object.assign(st.player, { s: 200, x: 2, v, boost: 0 });
  const x = 2 - TOUCH - (gap ?? 0);
  st.vehicles = gap === null ? [] : [{ type: 'moto', s: 212, x, ps: 212, px: x, v: other, cruise: other, lane: x, tint: 0 } satisfies Vehicle];
  return st;
}
const run = (st: ReturnType<typeof road>, seconds: number, input: Partial<Input> = {}) => {
  const seen: string[] = [];
  for (let i = 0; i < seconds / DT; i++) { stepRace(st, { ...NO_INPUT, ...input }); seen.push(...st.events.map((e) => e.type)); }
  return seen;
};
const count = (seen: string[], type: string) => seen.filter((t) => t === type).length;

test('lách sát được tính đúng một lần, cả xe cùng chiều lẫn ngược chiều', () => {
  for (const other of [8, -10]) {
    const st = road(0.3, 25, other);
    expect(count(run(st, 2, { gas: true }), 'near')).toBe(1);
    expect(st.player.boost).toBeCloseTo(BOOST.near);
    expect(st.bonus).toBe(STYLE.near);
  }
});
test('xa quá, chậm quá hoặc quẹt hông thì không tính', () => {
  expect(count(run(road(STYLE.gap + 0.2), 2, { gas: true }), 'near')).toBe(0);
  expect(count(run(road(0.3, 13, 8), 4), 'near')).toBe(0);
  const seen = run(road(-0.1), 2, { gas: true });
  expect(count(seen, 'brush')).toBeGreaterThan(0);
  expect(count(seen, 'near')).toBe(0);
});
test('Vọt nhanh hơn tốc độ tối đa, xả hết sau 4 giây rồi xe chậm lại', () => {
  const st = road(null, BIKES[0].vmax);
  st.player.boost = 1;
  run(st, BOOST.seconds - 0.1, { gas: true, boost: true });
  expect(st.player.v).toBeGreaterThan(BIKES[0].vmax * 1.12);
  expect(st.player.v).toBeLessThan(BIKES[0].vmax * BOOST.vmax);
  expect(st.player.boosting).toBe(true);
  run(st, 0.2, { gas: true, boost: true });
  expect([st.player.boost, st.player.boosting]).toEqual([0, false]);
  run(st, 5, { gas: true, boost: true });
  expect(st.player.v).toBeLessThan(BIKES[0].vmax * 1.03);
});
test('không bấm Vọt thì xe chạy y như khi không có Vọt', () => {
  const [full, empty] = [1, 0].map((boost) => { const st = road(null, 10); st.player.boost = boost; run(st, 5, { gas: true }); return st.player; });
  expect([full.s, full.v]).toEqual([empty.s, empty.v]);
  expect(full.boost).toBe(1);
});
test('thắng thì không vọt; ngã mất một nửa thanh', () => {
  const st = road();
  st.player.boost = 0.8;
  run(st, 0.5, { brake: true, boost: true });
  expect(st.player.boost).toBe(0.8);
  crash(st, st.player);
  expect(st.player.boost).toBeCloseTo(0.4);
});

function withFoe() {
  const st = createRace(RACES[0], BIKES[0], 1);
  st.vehicles = []; st.hazards = []; st.rivals.length = 1; st.time = 0;
  Object.assign(st.player, { s: 200, x: 0, v: 20, boost: 0 });
  Object.assign(st.rivals[0], { s: 200, x: 1.3, v: 20, aggression: 0, weapon: null });
  return { st, foe: st.rivals[0] };
}
test('hạ đối thủ thì nạp Vọt và có tiền; họ tự ngã thì không', () => {
  const { st, foe } = withFoe();
  crash(st, foe);
  expect([st.bonus, st.player.boost]).toEqual([0, 0]);
  foe.down = 0; foe.stamina = 5;
  expect(count(run(st, DT, { punch: true }), 'down')).toBe(1);
  expect(st.bonus).toBe(STYLE.down);
  expect(st.player.boost).toBeCloseTo(BOOST.hit + BOOST.down);
});
test('đá đối thủ văng vào xe khác cũng tính là hạ', () => {
  const { st } = withFoe();
  st.vehicles = [{ type: 'bus', s: 204, x: 4.2, ps: 204, px: 4.2, v: 19, cruise: 19, lane: 4.2, tint: 0 }];
  expect(count([...run(st, DT, { kick: true }), ...run(st, 0.7)], 'down')).toBe(1);
});
test('tiền thưởng không vượt mức tối đa của chặng, thanh Vọt không quá đầy', () => {
  const { st, foe } = withFoe();
  for (let i = 0; i < 20; i++) { foe.down = 0; crash(st, foe, st.player); }
  expect(st.bonus).toBe(RACES[0].prizes[0] * STYLE.cap);
  expect(st.player.boost).toBe(1);
});
