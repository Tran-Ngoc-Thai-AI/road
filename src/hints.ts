import { WINDUP } from './data';
import type { Save } from './save';
import { punchReach, type RaceState, targetOf } from './sim/race';

/** Chỉ người chưa về đích lần nào mới cần gợi ý. */
export const hintsFor = (best: Save['best'], touch: boolean) => (Object.keys(best).length ? undefined : new Hints(touch));

/** Gợi ý ngắn cho người mới, hiện đúng lúc cần, không dừng game. Mỗi câu một lần. */
export class Hints {
  private seen = new Set<string>();
  private quietUntil = 1.5;
  constructor(private touch: boolean) {}

  /** Câu cần hiện ở bước này, hoặc null. */
  next(st: RaceState): string | null {
    const { player: p, time: t } = st, key = (touch: string, keys: string) => (this.touch ? touch : keys);
    if (st.result || p.down > 0) return null;
    const say = (id: string, text: string, seconds = 3) => {
      if (this.seen.has(id)) return null;
      this.seen.add(id);
      this.quietUntil = t + seconds;
      return text;
    };
    // có người giơ vũ khí thì chen ngang câu khác, vì chỉ có nửa giây
    const threat = st.rivals.some((r) => r.windup > WINDUP * 0.6 && targetOf(st, r, punchReach(r)) === p);
    if (threat && targetOf(st, p, punchReach(p))) { const s = say('giat', key('Đấm ngay để giật vũ khí!', 'Bấm J ngay để giật vũ khí!'), 2); if (s) return s; }
    if (t < this.quietUntil) return null;
    if (!this.seen.has('lai')) return say('lai', key('Kéo ngón cái trái để lái, xe tự lên ga', 'Giữ W để chạy, A và D để lái'));
    if (targetOf(st, p, 2.5)) { const s = say('danh', key('Có người bên cạnh: Đấm hoặc Đá', 'Có người bên cạnh: J đấm, K đá')); if (s) return s; }
    if (t > 8 && !this.seen.has('lach')) return say('lach', 'Lách sát xe khác để nạp thanh Vọt');
    if (t > 13 && p.boost > 0.25 && !p.boosting) return say('vot', key('Giữ nút Vọt để tăng tốc', 'Giữ L để Vọt'));
    return null;
  }
}
