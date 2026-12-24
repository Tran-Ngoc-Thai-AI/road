import { BIKES, DT, RACES } from '../src/data';
import { autopilot } from '../src/sim/ai';
import { createRace, stepRace } from '../src/sim/race';

/** Người lái tự động: chạy hết ga, né xe, đấm khi có người bên cạnh. Trả về kết quả từng seed. old: chơi kiểu cũ, vứt mọi vũ khí giật được. boost: xả Vọt mỗi khi đường trống. bare: không ai có vũ khí, như trước plan v4. */
export function botRuns(race: number, bike: number, { seeds = 20, old = false, boost = false, bare = false } = {}) {
  return Array.from({ length: seeds }, (_, seed) => {
    const st = createRace(RACES[race], BIKES[bike], seed + 1);
    if (bare) st.rivals.forEach((r) => { r.weapon = null; });
    let falls = 0, rivalFalls = 0, slowest = Infinity;
    while (!st.result && st.time < 400) {
      if (old) st.player.weapon = null;
      const cmd = autopilot(st, st.player, 2, 99);
      stepRace(st, { ...cmd, punch: true, boost: boost && cmd.gas });
      for (const e of st.events) if (e.type === 'crash') { if (e.rider === st.player) falls++; else rivalFalls++; }
      if (st.time > 10) slowest = Math.min(slowest, st.player.v);
    }
    const s = [...st.rivals].sort((a, b) => b.s - a.s);
    return {
      seed: seed + 1, kind: st.result?.kind ?? 'timeout', place: st.result?.kind === 'finish' ? st.result.place : 0,
      time: Math.round(st.time - DT), falls, rivalFalls, bonus: st.bonus, health: Math.round(st.player.health),
      lead: Math.round(st.player.s - s[0].s), last: Math.round(st.player.s - s.at(-1)!.s),
    };
  });
}
