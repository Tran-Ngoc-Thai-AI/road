import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { Particles } from '../src/render/effects';

const burst = { at: new Vector3(), spread: 1, vel: new Vector3(), jitter: 1, life: 1, color: [1, 1, 1] as [number, number, number], alpha: 0.5 };

test('số hạt không vượt giới hạn và hạt nào cũng tắt', () => {
  const p = new Particles(50, 1, 9, false);
  p.emit(1000, burst);
  expect(p.live).toBe(50);
  for (let i = 0; i < 61; i++) p.step(1 / 60);
  expect(p.live).toBe(0);
  const alpha = p.points.geometry.getAttribute('color');
  expect(Array.from({ length: 50 }, (_, i) => alpha.getW(i)).every((a) => a === 0)).toBe(true);
});
