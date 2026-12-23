import { DT, HAZARDS, type HazardType, START_S, SIDEWALK, VEHICLES, type VehicleType } from '../data';
import type { RaceState } from './race';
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
  const barriers = st.hazards.filter((h) => h.type === 'barrier');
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
