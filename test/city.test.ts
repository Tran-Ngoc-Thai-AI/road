import { AdditiveBlending, type BufferGeometry, type Material, type Mesh } from 'three';
import { expect, test, vi } from 'vitest';
import { RACES } from '../src/data';
import { buildCity } from '../src/render/city';
import { lowerBound } from '../src/render/props';
import { Track } from '../src/sim/track';

// biển hiệu vẽ bằng canvas, ở đây chỉ cần canvas giả
const context = new Proxy({}, { get: () => () => undefined, set: () => true });
vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });

const snapshot = (i: number) => {
  const { group, props } = buildCity(RACES[i], new Track(RACES[i]));
  const walls = group.children.map((m) => [...((m as Mesh).geometry as BufferGeometry).getAttribute('position').array.slice(0, 600)]);
  const placed = Object.entries(props.placed).map(([kind, list]) => [kind, list.length, list.slice(0, 40).map((p) => [p.s, ...p.m.elements])]);
  return JSON.stringify([walls, placed]);
};

test('cùng seed ra cùng thành phố', () => {
  for (const i of [0, 1, 2]) expect(snapshot(i)).toBe(snapshot(i));
});
test('mỗi chặng có nét riêng', () => {
  const kinds = [0, 1, 2].map((i) => buildCity(RACES[i], new Track(RACES[i])).props.placed);
  expect(kinds[0].Lantern?.length).toBeGreaterThan(10); // Chợ Lớn treo lồng đèn
  expect(kinds[1].Rail?.length).toBeGreaterThan(50); // cầu Bình Thạnh
  expect(kinds[2].Lantern).toBeUndefined();
});
test('ánh biển hiệu hắt xuống đường chỉ có khi trời tối, và không quá nhiều', () => {
  const count = RACES.map((def) => {
    const track = new Track(def), spill = buildCity(def, track).group.children.filter((m) => ((m as Mesh).material as Material).blending === AdditiveBlending);
    return spill.reduce((n, m) => n + (m as Mesh).geometry.getAttribute('position').count / 3, 0) / track.total;
  });
  expect(count[0]).toBe(0);
  for (const n of count.slice(1)) { expect(n).toBeGreaterThan(0.5); expect(n).toBeLessThan(6); } // tam giác trên mỗi mét đường
});
test('đồ trang trí không nằm trên lòng đường', () => {
  for (const def of RACES) {
    const track = new Track(def), { placed } = buildCity(def, track).props;
    for (const [kind, list] of Object.entries(placed)) {
      if (kind === 'Lantern') continue; // treo cao phía trên đường
      for (const p of list) {
        const at = track.at(p.s), [x, , z] = p.m.elements.slice(12);
        expect(Math.hypot(x - at.x, z - at.z), `${def.id} ${kind} ở mét ${p.s}`).toBeGreaterThan(track.halfWidth);
      }
    }
  }
});
test('tìm đúng đoạn cần vẽ', () => {
  expect([0, 1, 2, 2.5, 9].map((x) => lowerBound([1, 2, 2, 5], x))).toEqual([0, 0, 1, 3, 4]);
});
