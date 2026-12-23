import { ATTACKS, COP, DT, HAZARDS, type HazardType, START_S, SIDEWALK, VEHICLES, type VehicleType } from '../data';
import { type Input, type RaceState, type Rider, targetOf } from './race';
import type { Track } from './track';

export type Vehicle = {
  type: VehicleType; s: number; x: number; ps: number; px: number;
  /** m/s dọc tuyến, âm là chạy ngược chiều */
  v: number; cruise: number; lane: number; tint: number;
};
export type Hazard = { type: HazardType; s: number; x: number };

const AHEAD = 340, BEHIND = 70;

const between = (rng: () => number, a: number, b: number) => a + (b - a) * rng();

export function makeHazards(track: Track, rng: () => number): Hazard[] {
  const out: Hazard[] = [];
  const w = track.halfWidth;
  for (let s = START_S + 120; s < track.finish - 40; s += between(rng, 60, 160)) {
    out.push({ type: 'pothole', s, x: between(rng, -w + 1, w - 1) });
  }
  for (let s = START_S + between(rng, 300, 600); s < track.finish - 100; s += between(rng, 350, 700)) {
    if (track.segmentAt(s).zone !== 'bridge') out.push({ type: 'barrier', s, x: rng() < 0.7 ? w - 1.4 : -w + 1.4 });
  }
  for (const side of [-1, 1]) {
    for (let s = START_S + 20; s < track.total - 20;) {
      const zone = track.segmentAt(s).zone;
      if (zone !== 'bridge' && zone !== 'park') {
        const type = zone === 'market' ? 'stall' : rng() < 0.5 ? 'banhmi' : 'cafe';
        out.push({ type, s, x: side * (w + SIDEWALK - 1.3) });
      }
      s += zone === 'market' ? between(rng, 5, 10) : between(rng, 22, 60);
    }
  }
  return out.sort((a, b) => a.s - b.s);
}

/** Vật cản có s trong khoảng [from, to]. Danh sách đã xếp theo s nên tìm nhị phân được. */
export function hazardsBetween(list: Hazard[], from: number, to: number): Hazard[] {
  let lo = 0, hi = list.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid].s < from) lo = mid + 1; else hi = mid; }
  let end = lo;
  while (end < list.length && list[end].s <= to) end++;
  return list.slice(lo, end);
}

function pickType(rng: () => number): VehicleType {
  let r = rng();
  for (const [type, d] of Object.entries(VEHICLES)) if ((r -= d.share) < 0) return type as VehicleType;
  return 'moto';
}

function place(st: RaceState, veh: Vehicle, from: number, to: number, sameWay: boolean) {
  const { rng } = st, w = st.track.halfWidth;
  veh.type = pickType(rng);
  const d = VEHICLES[veh.type];
  veh.cruise = veh.v = between(rng, ...d.v) * (sameWay ? 1 : -1);
  veh.tint = rng();
  for (let i = 0; i < 6; i++) {
    veh.s = between(rng, from, to);
    const lane = veh.type === 'moto' || veh.type === 'load' ? between(rng, 1, w - 0.8) : veh.type === 'car' && rng() < 0.5 ? w * 0.27 : w - d.wid / 2 - 0.7;
    veh.lane = veh.x = sameWay ? lane : -lane;
    if (st.vehicles.every((o) => o === veh || Math.abs(o.s - veh.s) > 12 || Math.abs(o.x - veh.x) > 2.4)) break;
  }
  veh.ps = veh.s; veh.px = veh.x;
}

export function spawnTraffic(st: RaceState) {
  for (let i = 0; i < st.def.traffic; i++) {
    const veh: Vehicle = { type: 'moto', s: 0, x: 0, ps: 0, px: 0, v: 0, cruise: 0, lane: 0, tint: 0 };
    st.vehicles.push(veh);
    place(st, veh, st.player.s + 60, st.player.s + AHEAD, i % 2 === 0);
  }
}

export function stepTraffic(st: RaceState) {
  const { vehicles, player } = st;
  const barriers = hazardsBetween(st.hazards, player.s - BEHIND - 40, player.s + AHEAD + 40).filter((h) => h.type === 'barrier');
  for (const a of vehicles) {
    a.ps = a.s; a.px = a.x;
    const dir = Math.sign(a.cruise), d = VEHICLES[a.type];
    let v = a.cruise, lane = a.lane;
    for (const h of barriers) {
      const gap = (h.s - a.s) * dir;
      const need = (HAZARDS.barrier.wid + d.wid) / 2 + 0.3;
      if (gap > -5 && gap < 35 && Math.abs(h.x - lane) < need) lane = h.x - Math.sign(h.x) * need;
    }
    for (const b of vehicles) {
      const gap = (b.s - a.s) * dir;
      if (b === a || gap <= 0 || Math.abs(b.x - a.x) > (d.wid + VEHICLES[b.type].wid) / 2 + 0.2) continue;
      const clear = gap - (d.len + VEHICLES[b.type].len) / 2;
      if (clear < 6) v = dir * Math.min(Math.abs(v), Math.max(0, Math.sign(b.v) === dir ? Math.abs(b.v) * (clear / 4) : 0));
    }
    a.v += Math.max(-8 * DT, Math.min(8 * DT, v - a.v));
    a.x += Math.max(-2 * DT, Math.min(2 * DT, lane - a.x));
    a.s += a.v * DT;

    const rel = a.s - player.s;
    if (rel < -BEHIND) place(st, a, player.s + AHEAD - 40, player.s + AHEAD, a.cruise > 0);
    else if (rel > AHEAD + 5) place(st, a, player.s - BEHIND + 2, player.s - 50, a.cruise > 0);
  }
}

/**
 * Lái tự động: chọn làn ít nguy hiểm nhất rồi lái về đó.
 * want là làn muốn tới khi đường trống, vmax là tốc độ muốn giữ.
 */
export function autopilot(st: RaceState, r: Rider, want: number, vmax: number): Input {
  const { track } = st, w = track.halfWidth - 0.7;
  const near: { gap: number; closing: number; x: number; reach: number }[] = [];
  const scan = (s: number, x: number, v: number, len: number, wid: number) => {
    const gap = s - r.s - (len + 1.8) / 2, closing = r.v - v;
    if (gap > -len - 1.8 && gap < 110 && closing > -2) near.push({ gap: Math.max(gap, 0), closing: Math.max(closing, 1), x, reach: (wid + 0.7) / 2 + 0.35 });
  };
  for (const o of st.vehicles) scan(o.s, o.x, o.v, VEHICLES[o.type].len, VEHICLES[o.type].wid);
  for (const h of hazardsBetween(st.hazards, r.s - 6, r.s + 115)) scan(h.s, h.x, 0, HAZARDS[h.type].len, HAZARDS[h.type].wid);

  let best = r.x, bestCost = Infinity, danger = 0;
  for (let cx = -w; cx <= w; cx += 0.5) {
    let cost = Math.abs(cx - r.x) * 0.25 + Math.abs(cx - want) * 0.2, risk = 0;
    const travel = Math.abs(cx - r.x) / 7;
    for (const o of near) {
      const ttc = o.gap / o.closing;
      if (ttc > 3.5) continue;
      if (Math.abs(o.x - cx) < o.reach) risk = Math.max(risk, 3.5 - ttc);
      // vật nằm giữa đường đi tới làn đó
      else if (r.v > 2 && (o.x - r.x) * (o.x - cx) < 0 && ttc < travel + 0.25) risk = Math.max(risk, 3.5 - ttc);
    }
    cost += risk * risk * 3;
    if (cost < bestCost) { bestCost = cost; best = cx; danger = risk; }
  }
  const p = track.at(r.s);
  const drift = (p.curve * r.v * r.v * 0.45) / (r.bike.grip * st.def.grip);
  const steer = Math.max(-1, Math.min(1, ((best - r.x) * 4 + drift) / 9.5));
  const brake = danger > 2.4;
  return { steer, gas: !brake && r.v < vmax, brake, punch: false, kick: false };
}

export function rivalInput(st: RaceState, r: Rider): Input {
  const { player, rng } = st, gap = r.s - player.s;
  // giữ đoàn đua không tản quá xa người chơi
  const pace = gap > 0 ? 1 - Math.min(gap / 700, 0.14) : 1 + Math.min(-gap / 700, 0.1);
  const fighting = Math.abs(gap) < 10 && player.down === 0 && r.aggression > 0.45;
  const want = fighting ? player.x + (Math.sign(r.x - player.x) || 1) * 1.4 : 1.2 + r.aggression * 4;
  const cmd = autopilot(st, r, want, r.bike.vmax * pace);
  if (targetOf(st, r, ATTACKS.punch.reach) === player && rng() < r.aggression * 1.3 * DT) cmd[rng() < 0.65 ? 'punch' : 'kick'] = true;
  return cmd;
}

export function copInput(st: RaceState, r: Rider): Input {
  const { player, rng } = st, gap = player.s - r.s;
  const chasing = st.cops.some((c) => c.rider === r && c.phase === 'chase');
  if (!chasing) return autopilot(st, r, st.track.halfWidth - 1.5, 8);
  const helpless = player.down > 0 || player.v < COP.slow;
  // đủ gần thì chạy kèm, người chơi nằm đất thì dừng lại bên cạnh
  const stopping = (r.v * r.v) / 30 + 3;
  const cmd = autopilot(st, r, player.x + (Math.sign(r.x - player.x) || 1) * 1.4, gap > 3 ? r.bike.vmax : Math.max(0, player.v + gap));
  if (helpless && gap < stopping) { cmd.gas = false; cmd.brake = true; }
  if (targetOf(st, r, ATTACKS.punch.reach) === player && rng() < 0.9 * DT) cmd.punch = true;
  return cmd;
}
