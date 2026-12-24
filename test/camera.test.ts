import { expect, test } from 'vitest';
import { BIKES, RACES, SIDEWALK, VEHICLES } from '../src/data';
import { cameraX } from '../src/render/view';
import { autopilot } from '../src/sim/ai';
import { createRace, stepRace } from '../src/sim/race';

test('máy quay theo xe như cũ khi ở lòng đường, và không theo lên vỉa hè', () => {
  for (const { halfWidth: w } of RACES) for (const side of [-1, 1]) {
    expect(cameraX(side * (w - 1), w)).toBeCloseTo(side * (w - 1) * 0.92);
    // cột điện gần nhất ở w + 0.45
    for (const x of [w + 1, w + SIDEWALK]) expect(Math.abs(cameraX(side * x, w))).toBeLessThan(w);
  }
});
test('máy quay ở mép đường không chui vào xe buýt, loại xe duy nhất cao hơn máy quay', () => {
  for (const def of RACES) {
    const st = createRace(def, BIKES[0], 3), edge = Math.abs(cameraX(99, def.halfWidth));
    let widest = 0;
    while (!st.result && st.time < 90) {
      stepRace(st, autopilot(st, st.player, 2, 99));
      for (const v of st.vehicles) if (v.type === 'bus') widest = Math.max(widest, Math.abs(v.x) + VEHICLES[v.type].wid / 2);
    }
    expect(widest).toBeGreaterThan(3);
    expect(widest).toBeLessThan(edge);
  }
});
