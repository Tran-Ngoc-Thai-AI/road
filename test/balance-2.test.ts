import { expect, test } from 'vitest';
import { botRuns } from './bot';

// Mỗi chặng một file để Vitest chạy song song. Bị bắt là kết cục hợp lệ nên được chừa tối đa 2 lượt.
test('chặng 2 với xe thứ 2: 20 seed đều kết thúc, hầu hết về đích và vào top 3', () => {
  const runs = botRuns(1, 1);
  expect(runs.filter((r) => r.kind === 'timeout')).toEqual([]);
  expect(runs.filter((r) => r.kind === 'finish').length).toBeGreaterThanOrEqual(18);
  expect(runs.filter((r) => r.place >= 1 && r.place <= 3).length).toBeGreaterThanOrEqual(14);
}, 120_000);
test('chơi kiểu cũ, không giữ vũ khí: vẫn thắng được như trước', () => {
  const runs = botRuns(1, 1, { old: true });
  expect(runs.filter((r) => r.kind === 'finish').length).toBeGreaterThanOrEqual(18);
  expect(runs.filter((r) => r.place >= 1 && r.place <= 3).length).toBeGreaterThanOrEqual(14);
  // trước khi có vũ khí, mỗi lượt ngã trung bình 1.15 lần
  expect(runs.reduce((n, r) => n + r.falls, 0) / runs.length).toBeLessThanOrEqual(1.65);
}, 120_000);
