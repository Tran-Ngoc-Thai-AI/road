import { expect, test } from 'vitest';
import { botRuns } from './bot';

// Mỗi chặng một file để Vitest chạy song song. Bị bắt là kết cục hợp lệ nên được chừa tối đa 2 lượt.
test('chặng 1 với xe thứ 1: 20 seed đều kết thúc, hầu hết về đích và vào top 3', () => {
  const runs = botRuns(0, 0);
  expect(runs.filter((r) => r.kind === 'timeout')).toEqual([]);
  expect(runs.filter((r) => r.kind === 'finish').length).toBeGreaterThanOrEqual(18);
  expect(runs.filter((r) => r.place >= 1 && r.place <= 3).length).toBeGreaterThanOrEqual(15);
}, 120_000);
