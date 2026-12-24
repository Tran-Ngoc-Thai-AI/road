import { expect, test } from 'vitest';
import { BIKES, DT, RACES, WINDUP } from '../src/data';
import { Hints, hintsFor } from '../src/hints';
import { autopilot } from '../src/sim/ai';
import { createRace, stepRace } from '../src/sim/race';

test('mỗi gợi ý hiện một lần, không dồn dập, có đủ cách lái và Vọt', () => {
  for (const touch of [true, false]) {
    const st = createRace(RACES[0], BIKES[0], 2), hints = new Hints(touch), seen: [number, string][] = [];
    while (st.time < 60 && !st.result) {
      stepRace(st, autopilot(st, st.player, 2, 99));
      const text = hints.next(st);
      if (text) seen.push([st.time, text]);
    }
    const texts = seen.map(([, t]) => t);
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts[0]).toMatch(touch ? /ngón cái/ : /W/);
    expect(texts.some((t) => t.includes('Lách sát'))).toBe(true);
    expect(texts.some((t) => (touch ? /nút Vọt/ : /Giữ L/).test(t))).toBe(true);
    seen.forEach(([t, text], i) => { if (i && !text.includes('giật')) expect(t - seen[i - 1][0]).toBeGreaterThan(1.9); });
  }
});
test('đã về đích một lần thì hết gợi ý', () => {
  expect(hintsFor({}, true)).toBeDefined();
  expect(hintsFor({ [RACES[0].id]: 5 }, true)).toBeUndefined();
});
test('đối thủ giơ vũ khí thì nhắc ngay, kể cả khi câu khác đang hiện', () => {
  const st = createRace(RACES[0], BIKES[0], 1), hints = new Hints(false), [foe] = st.rivals;
  st.rivals.length = 1; st.time = 2;
  expect(hints.next(st)).toMatch(/W/);
  Object.assign(foe, { s: st.player.s, x: st.player.x + 1.3, windup: WINDUP, weapon: { type: 'dep', uses: 8 } });
  st.time += DT;
  expect(hints.next(st)).toMatch(/giật/);
});
