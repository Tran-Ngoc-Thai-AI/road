import { expect, test } from 'vitest';
import { ATTACKS, BIKES, FALL_TIME, MAX_STAMINA, RACES } from '../src/data';
import { autopilot } from '../src/sim/ai';
import { createRace, type Input, NO_INPUT, placeOf, stepRace } from '../src/sim/race';

/** Người chơi ở x=2 và một đối thủ hiền chạy song song bên phải. */
function duel(dx = 1.3, ds = 0) {
  const st = createRace(RACES[0], BIKES[0], 1);
  st.vehicles = []; st.hazards = []; st.rivals.length = 1; st.time = 0;
  const [foe] = st.rivals;
  foe.aggression = 0;
  Object.assign(st.player, { s: 200, x: 0, v: 20 });
  Object.assign(foe, { s: 200 + ds, x: dx, v: 20 });
  return { st, foe };
}
const step = (st: ReturnType<typeof duel>['st'], input: Partial<Input>, n = 1) => { for (let i = 0; i < n; i++) stepRace(st, { ...NO_INPUT, ...input }); };

test('đấm trúng trong tầm, trượt ngoài tầm', () => {
  const near = duel();
  step(near.st, { punch: true });
  expect(near.foe.stamina).toBeLessThan(MAX_STAMINA - ATTACKS.punch.damage + 1);
  for (const far of [duel(3), duel(1.3, 4)]) {
    step(far.st, { punch: true });
    expect(far.foe.stamina).toBe(MAX_STAMINA);
    expect(far.st.player.attack).not.toBeNull();
  }
});

test('giữ nút vẫn phải chờ giữa hai đòn', () => {
  const { st } = duel();
  let swings = 0;
  for (let i = 0; i < 60; i++) { step(st, { punch: true }); swings += st.events.filter((e) => e.type === 'swing' && e.rider === st.player).length; }
  expect(swings).toBe(3); // 1 giây, chờ 0,45 giây
});

test('hết sức thì ngã, và người đang nằm không bị đánh tiếp', () => {
  const { st, foe } = duel();
  foe.stamina = 10;
  step(st, { punch: true });
  expect(foe.down).toBeGreaterThan(0);
  const left = foe.stamina;
  st.player.cooldown = 0;
  step(st, { punch: true });
  expect(foe.stamina).toBe(left);
});

test('đá đối thủ vào xe đang chạy thì đối thủ ngã, còn khỏe cũng vậy', () => {
  const { st, foe } = duel();
  st.vehicles = [{ type: 'bus', s: 204, x: 4.2, ps: 204, px: 4.2, v: 19, cruise: 19, lane: 4.2, tint: 0 }];
  step(st, { kick: true });
  step(st, {}, 40);
  expect(foe.down).toBeGreaterThan(0);
  expect(foe.down).toBeLessThanOrEqual(FALL_TIME);
  expect(st.player.down).toBe(0);
});

test('thứ hạng tính cả người đã về đích', () => {
  const st = createRace(RACES[0], BIKES[0], 1);
  expect(placeOf(st)).toBe(8);
  st.player.s = 1000;
  expect(placeOf(st)).toBe(1);
  st.rivals[0].finishedAt = 10; st.rivals[1].s = 1200;
  expect(placeOf(st)).toBe(3);
});

test('không ai chạy trong lúc đếm ngược', () => {
  const st = createRace(RACES[0], BIKES[0], 1);
  const s = [st.player, ...st.rivals].map((r) => r.s);
  step(st, { gas: true }, 170);
  expect([st.player, ...st.rivals].map((r) => r.s)).toEqual(s);
});

test('lái tự động đi hết chặng và có thứ hạng', () => {
  const st = createRace(RACES[0], BIKES[0], 1);
  st.cops = []; // ở đây chỉ xét thứ hạng; chạy đủ cảnh sát nằm ở balance.test.ts
  let i = 0;
  for (; i < 60 * 300 && !st.result; i++) stepRace(st, autopilot(st, st.player, 2, 99));
  expect(st.result?.kind).toBe('finish');
  const ahead = st.rivals.filter((r) => r.finishedAt !== null).length;
  expect(st.result).toEqual({ kind: 'finish', place: ahead + 1 });
});
