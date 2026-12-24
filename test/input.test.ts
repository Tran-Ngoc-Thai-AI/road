import { expect, test } from 'vitest';
import { Controls, slideSteer } from '../src/input';

test('giữ nhiều nút cùng lúc', () => {
  const c = new Controls();
  c.press('KeyW', 'gas'); c.press('KeyA', 'left'); c.press('KeyJ', 'punch');
  expect(c.read()).toEqual({ steer: -1, gas: true, brake: false, punch: true, kick: false });
  c.press('KeyD', 'right');
  expect(c.read().steer).toBe(0);
  c.release('KeyA');
  expect(c.read().steer).toBe(1);
});

test('hai phím cùng một lệnh: thả một phím vẫn còn giữ', () => {
  const c = new Controls();
  c.press('KeyA', 'left'); c.press('ArrowLeft', 'left');
  c.release('KeyA');
  expect(c.read().steer).toBe(-1);
});

test('ngón tay trượt sang nút khác thì đổi lệnh', () => {
  const c = new Controls();
  c.press('ngon-1', 'left'); c.press('ngon-2', 'punch'); c.press('ngon-1', 'right');
  expect(c.read()).toMatchObject({ steer: 1, punch: true });
});

test('phím L là Vọt, giữ cùng ga được', () => {
  const c = new Controls();
  c.press('KeyW', 'gas'); c.press('KeyL', 'boost');
  expect(c.read()).toMatchObject({ gas: true, boost: true });
});

test('vùng trượt: trượt ít lái nhẹ, trượt nhiều lái gắt, đối xứng hai bên', () => {
  expect(slideSteer(0)).toBe(0);
  expect(slideSteer(3)).toBe(0); // ngón tay run
  expect(slideSteer(20)).toBeGreaterThan(0.05);
  expect(slideSteer(20)).toBeLessThan(0.3);
  expect(slideSteer(60)).toBe(1);
  expect(slideSteer(500)).toBe(1);
  for (const dx of [10, 35, 90]) expect(slideSteer(-dx)).toBe(-slideSteer(dx));
});
test('vừa trượt lái vừa bấm nút, nhả hết thì thẳng lái', () => {
  const c = new Controls();
  c.slide = -0.4; c.press('ngon-2', 'punch');
  expect(c.read()).toMatchObject({ steer: -0.4, punch: true });
  c.press('KeyA', 'left');
  expect(c.read().steer).toBe(-1);
  c.clear();
  expect(c.read().steer).toBe(0);
});

test('mất focus thì thả hết', () => {
  const c = new Controls();
  c.press('KeyW', 'gas'); c.press('KeyA', 'left');
  c.clear();
  expect(c.read()).toEqual({ steer: 0, gas: false, brake: false, punch: false, kick: false });
});

test('ga tự động trên cảm ứng nhả ra khi thắng', () => {
  const c = new Controls();
  c.autoGas = true;
  expect(c.read().gas).toBe(true);
  c.press('ngon-1', 'brake');
  expect(c.read()).toMatchObject({ gas: false, brake: true });
});
