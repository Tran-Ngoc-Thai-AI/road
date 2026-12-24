import { DT } from './data';
import type { RaceEvent, Rider } from './sim/race';

/** Khựng hình bao nhiêu giây sau một sự kiện, để cú va chạm có lực. */
export function freezeOf(e: RaceEvent, player: Rider): number {
  if (e.type === 'down' || (e.type === 'crash' && e.rider === player)) return 0.1;
  if (e.type === 'hit' && (e.rider === player || e.by === player)) return e.weapon === 'chao' ? 0.1 : e.weapon ? 0.07 : 0.05;
  return 0;
}

/** Điện thoại rung bao nhiêu mili giây; chỉ những gì xảy ra với người chơi. */
export function buzzOf(e: RaceEvent, player: Rider): number {
  if (e.type === 'hit') return e.rider === player ? 45 : e.by === player ? 25 : 0;
  if (e.type === 'down') return 60;
  if (e.rider !== player) return 0;
  return { crash: 180, pothole: 35, near: 12, brush: 20, steal: 30 }[e.type as string] ?? 0;
}

/** Đồng hồ của ván chơi: đổi thời gian thật thành các bước mô phỏng đều nhau. Khựng chỉ dời bước sang sau, không đổi bước nào. */
export class Clock {
  private acc = 0;
  private frozen = 0;
  freeze(seconds: number) { this.frozen = Math.max(this.frozen, seconds); }
  reset() { this.acc = this.frozen = 0; }
  /** Trả về phần lẻ của bước kế tiếp (0 đến 1), để vẽ nội suy. */
  advance(dt: number, step: () => void): number {
    const wait = Math.min(this.frozen, dt);
    this.frozen -= wait;
    this.acc += dt - wait;
    while (this.acc >= DT && this.frozen === 0) { step(); this.acc -= DT; }
    // vừa khựng giữa chừng thì bỏ phần thời gian dư, kẻo hết khựng lại chạy nhanh bù
    if (this.frozen > 0) this.acc = Math.min(this.acc, DT * 0.999);
    return this.acc / DT;
  }
}
