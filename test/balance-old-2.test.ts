import { expect, test } from 'vitest';
import { botRuns } from './bot';

test('chơi kiểu cũ, không giữ vũ khí, không Vọt: vẫn thắng được như trước', () => {
  const runs = botRuns(1, 1, { old: true });
  expect(runs.filter((r) => r.kind === 'finish').length).toBeGreaterThanOrEqual(18);
  expect(runs.filter((r) => r.place >= 1 && r.place <= 3).length).toBeGreaterThanOrEqual(14);
  const time = (list: typeof runs) => { const done = list.filter((r) => r.kind === 'finish'); return done.reduce((n, r) => n + r.time, 0) / done.length; };
  expect(time(botRuns(1, 1, { boost: true })), 'biết dùng Vọt thì phải nhanh hơn').toBeLessThan(time(runs));
  // trước khi có vũ khí, mỗi lượt ngã trung bình 1.15 lần
  expect(runs.reduce((n, r) => n + r.falls, 0) / runs.length).toBeLessThanOrEqual(1.65);
}, 120_000);
