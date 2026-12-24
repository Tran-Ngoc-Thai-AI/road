import { expect, test } from 'vitest';
import { BIKES, DT, RACES } from '../src/data';
import { buzzOf, Clock, freezeOf } from '../src/feel';
import { autopilot } from '../src/sim/ai';
import { createRace, stepRace } from '../src/sim/race';

/** Chạy đúng count bước qua đồng hồ, với khung hình dài ngắn khác nhau. */
function play(count: number, freeze: boolean) {
  const st = createRace(RACES[0], BIKES[0], 3), clock = new Clock();
  let steps = 0, seconds = 0, stops = 0;
  const step = () => {
    if (steps >= count) return;
    steps++;
    stepRace(st, { ...autopilot(st, st.player, 2, 99), punch: true });
    for (const e of st.events) { const s = freezeOf(e, st.player); if (s && freeze) { clock.freeze(s); stops++; } }
  };
  for (let i = 0; steps < count; i++) { const dt = [1 / 120, 1 / 60, 1 / 24][i % 3]; clock.advance(dt, step); seconds += dt; }
  return { stops, seconds, state: [st.player, ...st.rivals].map((r) => [r.s, r.x, r.v, r.stamina, r.health]) };
}
test('khựng hình làm ván dài hơn một chút nhưng không đổi kết quả mô phỏng', () => {
  const smooth = play(2400, false), punchy = play(2400, true);
  expect(punchy.stops).toBeGreaterThan(3);
  expect(punchy.seconds).toBeGreaterThan(smooth.seconds);
  expect(punchy.state).toEqual(smooth.state);
});
test('đang khựng thì đứng yên, hết khựng thì chạy tiếp mà không chạy bù', () => {
  const clock = new Clock();
  let steps = 0;
  const step = () => { steps++; };
  clock.freeze(0.1);
  for (let i = 0; i < 5; i++) clock.advance(DT, step);
  expect(steps).toBe(0);
  for (let i = 0; i < 7; i++) clock.advance(DT, step);
  expect(steps).toBeGreaterThanOrEqual(5);
  expect(steps).toBeLessThanOrEqual(6);
});
test('chỉ khựng khi người chơi có tham gia, và không quá 0,1 giây', () => {
  const st = createRace(RACES[0], BIKES[0], 1), [a, b] = st.rivals, p = st.player;
  expect(freezeOf({ type: 'hit', rider: a, by: b, weapon: 'chao' }, p)).toBe(0);
  expect(freezeOf({ type: 'crash', rider: a }, p)).toBe(0);
  for (const e of [{ type: 'hit', rider: a, by: p }, { type: 'hit', rider: p, by: a, weapon: 'choi' }, { type: 'crash', rider: p }, { type: 'down', rider: a }] as const) {
    expect(freezeOf(e, p)).toBeGreaterThanOrEqual(0.05);
    expect(freezeOf(e, p)).toBeLessThanOrEqual(0.1);
  }
});
test('điện thoại chỉ rung vì chuyện của người chơi', () => {
  const st = createRace(RACES[0], BIKES[0], 1), [a, b] = st.rivals, p = st.player;
  for (const e of [{ type: 'hit', rider: a, by: b }, { type: 'crash', rider: a }, { type: 'go', rider: p }] as const) expect(buzzOf(e, p)).toBe(0);
  expect(buzzOf({ type: 'crash', rider: p }, p)).toBeGreaterThan(buzzOf({ type: 'hit', rider: a, by: p }, p));
});
