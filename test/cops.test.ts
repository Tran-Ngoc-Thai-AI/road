import { expect, test } from 'vitest';
import { BIKES, COP, DT, RACES } from '../src/data';
import { createRace, crash, type Input, NO_INPUT, type RaceState, stepRace } from '../src/sim/race';

/** Đường trống, người chơi vừa chạm mốc làm cảnh sát xuất hiện. */
function chase(v = BIKES[0].vmax, race = RACES[0], bike = BIKES[0]): RaceState {
  const st = createRace(race, bike, 1);
  st.vehicles = []; st.hazards = []; st.rivals = []; st.time = 0;
  st.player.s = st.cops[0].at; st.player.v = v;
  return st;
}
const run = (st: RaceState, seconds: number, input: Partial<Input> = {}, each?: () => void) => {
  for (let i = 0; i < seconds / DT && !st.result; i++) { stepRace(st, { ...NO_INPUT, ...input }); each?.(); }
};

test('chưa tới mốc thì chưa có cảnh sát', () => {
  const st = chase();
  st.player.s -= 50;
  run(st, 0.5, { gas: true });
  expect(st.cops[0].phase).toBe('wait');
});

test('dừng xe thì bị bắt sau đúng 1,5 giây bị áp sát', () => {
  const st = chase(10);
  let close = 0;
  run(st, 20, { brake: true }, () => { if (st.bust > 0) close++; });
  expect(st.result).toEqual({ kind: 'busted' });
  expect(close * DT).toBeCloseTo(COP.bustTime, 1);
});

test('đang chạy hết ga mà thắng gấp thì cảnh sát ở chặng nào cũng dừng kịp bên cạnh', () => {
  const missed: string[] = [];
  for (const race of RACES) for (const bike of BIKES) for (const seconds of [0, 2, 5, 10, 15]) {
    const st = chase(bike.vmax, race, bike), cop = st.cops[0];
    for (let i = 0; i < seconds / DT; i++) stepRace(st, { ...NO_INPUT, gas: true, steer: Math.max(-1, Math.min(1, (2 - st.player.x) * 0.5)) });
    if (cop.phase !== 'chase') continue; // đã cắt đuôi
    run(st, 15, { brake: true });
    if (st.result?.kind !== 'busted') missed.push(`${race.id} ${bike.id} ${seconds} giây: cách ${Math.round(cop.rider.s - st.player.s)} m`);
  }
  expect(missed).toEqual([]);
});

test('ngã khi cảnh sát ở sát sau lưng thì bị bắt', () => {
  const st = chase(20);
  run(st, 0.1, { gas: true });
  st.cops[0].rider.s = st.player.s - 8;
  crash(st, st.player);
  run(st, 6, { gas: true });
  expect(st.result).toEqual({ kind: 'busted' });
});

test('chạy hết ga thì không bị bắt và cắt được đuôi', () => {
  const st = chase();
  const drive = () => { for (let i = 0; i < COP.patience / DT + 60 && !st.result; i++) stepRace(st, { ...NO_INPUT, gas: true, steer: Math.max(-1, Math.min(1, (2 - st.player.x) * 0.5)) }); };
  drive();
  expect(st.result?.kind).not.toBe('busted');
  expect(st.cops[0].phase).toBe('gone');
});

test('cảnh sát đang nằm đất thì không bắt được ai', () => {
  const st = chase(0);
  run(st, 0.05);
  const cop = st.cops[0].rider;
  cop.s = st.player.s - 2; cop.x = st.player.x + 1; cop.v = 0;
  crash(st, cop);
  run(st, 2.5);
  expect(st.result).toBeNull();
});
