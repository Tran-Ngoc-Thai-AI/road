import { describe, expect, test } from 'vitest';
import { BIKES, RACES, REPAIR_COST } from '../src/data';
import { buyBike, newSave, parseSave, settle } from '../src/save';

describe('kết quả chặng', () => {
  test('hạng 1, 2, 3 có thưởng và mở chặng sau', () => {
    for (const place of [1, 2, 3]) {
      const o = settle(newSave(), 0, { kind: 'finish', place });
      expect(o.save.money).toBe(RACES[0].prizes[place - 1]);
      expect(o.save.unlocked).toBe(2);
      expect(o.unlockedNew).toBe(true);
    }
  });
  test('hạng 4 không có gì, không mở chặng', () => {
    const o = settle(newSave(), 0, { kind: 'finish', place: 4 });
    expect([o.change, o.save.unlocked, o.save.best.cholon]).toEqual([0, 1, 4]);
  });
  test('thắng chặng cuối không mở quá số chặng', () => {
    expect(settle({ ...newSave(), unlocked: 3 }, 2, { kind: 'finish', place: 1 }).save.unlocked).toBe(3);
  });
  test('phạt và sửa xe trừ đúng tiền, không âm', () => {
    const rich = { ...newSave(), money: 9_000_000 };
    expect(settle(rich, 0, { kind: 'busted' }).change).toBe(-RACES[0].fine);
    expect(settle(rich, 0, { kind: 'wrecked' }).change).toBe(-REPAIR_COST);
    expect(settle({ ...newSave(), money: 100 }, 2, { kind: 'busted' }).save.money).toBe(0);
  });
  test('thưởng chơi táo bạo chỉ nhận khi về đích', () => {
    const win = settle(newSave(), 0, { kind: 'finish', place: 5 }, 120_000);
    expect([win.change, win.bonus, win.save.money, win.save.unlocked]).toEqual([120_000, 120_000, 120_000, 1]);
    for (const kind of ['busted', 'wrecked'] as const) {
      const o = settle({ ...newSave(), money: 9_000_000 }, 0, { kind }, 120_000);
      expect(o.bonus).toBe(0);
      expect(o.change).toBe(kind === 'busted' ? -RACES[0].fine : -REPAIR_COST);
    }
  });
  test('giữ thành tích tốt nhất và không sửa bản lưu cũ', () => {
    const a = settle(newSave(), 0, { kind: 'finish', place: 2 }).save;
    const b = settle(a, 0, { kind: 'finish', place: 6 }).save;
    expect(b.best.cholon).toBe(2);
    expect(newSave().best).toEqual({});
  });
});

describe('mua xe', () => {
  const id = BIKES[1].id, price = BIKES[1].price;
  test('đủ tiền thì trừ đúng giá', () => {
    expect(buyBike({ ...newSave(), money: price + 5 }, id)).toMatchObject({ money: 5, bike: id, bikes: ['cub', id] });
  });
  test('thiếu tiền, đã có hoặc xe không tồn tại thì không mua', () => {
    expect(buyBike({ ...newSave(), money: price - 1 }, id)).toBeNull();
    expect(buyBike({ ...newSave(), money: 1e9, bikes: ['cub', id] }, id)).toBeNull();
    expect(buyBike({ ...newSave(), money: 1e9 }, 'xe-tang')).toBeNull();
  });
});

describe('đọc dữ liệu lưu', () => {
  test('lưu rồi đọc lại giống hệt', () => {
    const s = { money: 123, bikes: ['cub', 'so'], bike: 'so', unlocked: 2, best: { cholon: 1 }, muted: true };
    expect(parseSave(JSON.stringify(s))).toEqual(s);
  });
  test.each([null, '', '{hỏng', 'null', '5', '"x"', '[]', '{"money":-5,"bikes":"x","bike":"con","unlocked":99.5,"best":7}', '{"money":1e400,"best":{"cholon":0}}'])('dữ liệu hỏng %s thì về mặc định', (raw) => {
    expect(parseSave(raw)).toEqual(newSave());
  });
  test('mức đồ họa: nhớ lựa chọn, giá trị lạ thì bỏ, bản lưu cũ vẫn đọc được', () => {
    const old = { money: 7_000_000, bikes: ['cub', 'so'], bike: 'so', unlocked: 2, best: {}, muted: false };
    expect(parseSave(JSON.stringify({ ...old, quality: 'low' }))).toEqual({ ...old, quality: 'low' });
    for (const bad of ['ultra', 1, null, {}]) expect(parseSave(JSON.stringify({ ...old, quality: bad }))).toEqual(old);
  });
  test('không dùng được xe chưa mua', () => {
    expect(parseSave('{"bikes":["cub"],"bike":"con"}').bike).toBe('cub');
  });
});
