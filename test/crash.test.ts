import { expect, test } from 'vitest';
import { BIKES, RACES, VEHICLES } from '../src/data';
import type { Vehicle } from '../src/sim/ai';
import { createRace, NO_INPUT, stepRace } from '../src/sim/race';

const veh = (o: Partial<Vehicle>): Vehicle => ({ type: 'moto', s: 0, x: 2, ps: 0, px: 0, v: 0, cruise: 0, lane: 2, tint: 0, ...o });
function setup(v: number, vehicles: Vehicle[] = []) {
  const st = createRace(RACES[0], BIKES[2], 1);
  st.vehicles = vehicles; st.hazards = []; st.rivals = []; st.time = 0;
  Object.assign(st.player, { s: 200, ps: 200, x: 2, v });
  return st;
}
const run = (st: ReturnType<typeof setup>, n: number, input = {}) => { for (let i = 0; i < n; i++) stepRace(st, { ...NO_INPUT, ...input }); };

test('đấu đầu ở tốc độ tối đa không bao giờ xuyên qua xe nhỏ nhất', () => {
  for (let off = 0; off < 1; off += 0.05) {
    const st = setup(BIKES[2].vmax, [veh({ s: 230 + off, v: -VEHICLES.moto.v[1], cruise: -VEHICLES.moto.v[1] })]);
    run(st, 60, { gas: true });
    expect(st.player.down).toBeGreaterThan(0);
  }
});

test('ngã xong thì đứng dậy chạy tiếp và xe bị hư', () => {
  const st = setup(30, [veh({ s: 215 })]);
  run(st, 40, { gas: true });
  expect(st.player.down).toBeGreaterThan(0);
  expect(st.player.health).toBeLessThan(BIKES[2].durability);
  st.vehicles = [];
  run(st, 60 * 5, { gas: true });
  expect(st.player.down).toBe(0);
  expect(st.player.v).toBeGreaterThan(5);
});

test('xe hỏng hẳn thì thua', () => {
  const st = setup(30, [veh({ s: 215 })]);
  st.player.health = 5;
  run(st, 40, { gas: true });
  expect(st.result).toEqual({ kind: 'wrecked' });
});

test('chạm nhẹ và quẹt hông không làm ngã', () => {
  const bump = setup(12, [veh({ s: 206, v: 8, cruise: 8 })]);
  run(bump, 120);
  expect(bump.player.down).toBe(0);
  const side = setup(30, [veh({ s: 215, x: 2.65, lane: 2.65 })]);
  run(side, 60);
  expect(side.player.down).toBe(0);
  expect(side.player.s).toBeGreaterThan(215);
});

test('ổ gà làm chậm nhưng không ngã', () => {
  const st = setup(30);
  st.hazards = [{ type: 'pothole', s: 205, x: 2 }];
  run(st, 20);
  expect(st.player.down).toBe(0);
  expect(st.player.v).toBeLessThan(23);
});

test('cùng seed và cùng thao tác cho cùng kết quả', () => {
  const play = (seed: number) => {
    const st = createRace(RACES[2], BIKES[1], seed);
    for (let i = 0; i < 1800; i++) stepRace(st, { ...NO_INPUT, gas: true, steer: Math.sin(i / 40) });
    return JSON.stringify([st.player, st.rivals, st.vehicles]);
  };
  expect(play(5)).toBe(play(5));
  expect(play(5)).not.toBe(play(6));
});

test('xe cộ luôn ở quanh người chơi và đúng chiều', () => {
  const st = createRace(RACES[1], BIKES[0], 3);
  for (let i = 0; i < 3600; i++) {
    stepRace(st, { ...NO_INPUT, gas: true });
    for (const o of st.vehicles) {
      expect(Math.abs(o.s - st.player.s)).toBeLessThan(420);
      expect(o.x * o.cruise).toBeGreaterThan(-0.5 * Math.abs(o.cruise));
    }
  }
});

test('dừng sát rào chắn vẫn dắt xe sang bên rồi chạy tiếp được', () => {
  const st = setup(0);
  st.hazards = [{ type: 'barrier', s: 203, x: 2 }];
  run(st, 60, { gas: true });
  expect(st.player.s).toBeLessThan(203);
  run(st, 60 * 4, { gas: true, steer: -1 });
  expect(st.player.s).toBeGreaterThan(210);
});
