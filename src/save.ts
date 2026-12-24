import { BIKES, RACES, REPAIR_COST } from './data';
import type { RaceState } from './sim/race';

export type Save = {
  money: number; bikes: string[]; bike: string;
  /** số chặng đã mở */
  unlocked: number;
  best: Record<string, number>;
  muted: boolean;
  /** mức đồ họa người chơi đã chọn; chưa chọn thì tùy máy */
  quality?: 'high' | 'low';
};

const KEY = 'quai-xe-sai-gon';
export const newSave = (): Save => ({ money: 0, bikes: [BIKES[0].id], bike: BIKES[0].id, unlocked: 1, best: {}, muted: false });

/** Dữ liệu lưu có thể bị hỏng hoặc sửa tay: phần nào sai thì lấy mặc định phần đó. */
export function parseSave(raw: string | null): Save {
  const out = newSave();
  let d: Partial<Record<keyof Save, unknown>>;
  try { d = JSON.parse(raw ?? '{}'); } catch { return out; }
  if (typeof d !== 'object' || d === null) return out;
  if (Number.isSafeInteger(d.money) && (d.money as number) >= 0) out.money = d.money as number;
  if (Array.isArray(d.bikes)) out.bikes = BIKES.filter((b) => b.price === 0 || (d.bikes as unknown[]).includes(b.id)).map((b) => b.id);
  if (out.bikes.includes(d.bike as string)) out.bike = d.bike as string;
  if (Number.isInteger(d.unlocked)) out.unlocked = Math.min(RACES.length, Math.max(1, d.unlocked as number));
  if (typeof d.best === 'object' && d.best !== null) {
    for (const r of RACES) {
      const place = (d.best as Record<string, unknown>)[r.id];
      if (Number.isInteger(place) && (place as number) >= 1 && (place as number) <= 8) out.best[r.id] = place as number;
    }
  }
  out.muted = d.muted === true;
  if (d.quality === 'high' || d.quality === 'low') out.quality = d.quality;
  return out;
}

export function loadSave(): Save {
  try { return parseSave(localStorage.getItem(KEY)); } catch { return newSave(); }
}
/** Trả về false khi trình duyệt chặn hoặc hết chỗ lưu. */
export function storeSave(s: Save): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

/** change gồm cả bonus */
export type Outcome = { save: Save; change: number; bonus: number; unlockedNew: boolean };

export function settle(save: Save, raceIndex: number, result: NonNullable<RaceState['result']>, bonus = 0): Outcome {
  const race = RACES[raceIndex], next = structuredClone(save);
  let change = 0;
  if (result.kind === 'finish') {
    change = (race.prizes[result.place - 1] ?? 0) + bonus;
    next.best[race.id] = Math.min(result.place, save.best[race.id] ?? Infinity);
    if (result.place <= 3) next.unlocked = Math.max(save.unlocked, Math.min(RACES.length, raceIndex + 2));
  } else {
    bonus = 0;
    const cost = result.kind === 'busted' ? race.fine : REPAIR_COST;
    change = -Math.min(cost, save.money); // không bao giờ nợ
  }
  next.money += change;
  return { save: next, change, bonus, unlockedNew: next.unlocked > save.unlocked };
}

/** Mua xe rồi leo lên luôn. Trả về null khi không mua được. */
export function buyBike(save: Save, id: string): Save | null {
  const bike = BIKES.find((b) => b.id === id);
  if (!bike || save.bikes.includes(id) || save.money < bike.price) return null;
  return { ...save, money: save.money - bike.price, bikes: [...save.bikes, id], bike: id };
}
