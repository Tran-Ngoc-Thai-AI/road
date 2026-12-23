import { expect, test } from 'vitest';
import { makeRng } from '../src/sim/rng';

test('cùng seed cho cùng dãy số trong [0, 1)', () => {
  const a = makeRng(7), b = makeRng(7);
  const xs = Array.from({ length: 1000 }, a);
  expect(xs).toEqual(Array.from({ length: 1000 }, b));
  expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  expect(xs).not.toEqual(Array.from({ length: 1000 }, makeRng(8)));
});
