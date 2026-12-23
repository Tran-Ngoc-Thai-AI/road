import { type BikeDef, DT, FALL_TIME, HAZARDS, type RaceDef, SIDEWALK, START_S, VEHICLES } from '../data';
import { type Hazard, makeHazards, spawnTraffic, stepTraffic, type Vehicle } from './ai';
import { makeRng } from './rng';
import { Track } from './track';

export type Input = { steer: number; gas: boolean; brake: boolean; punch: boolean; kick: boolean };
export const NO_INPUT: Input = { steer: 0, gas: false, brake: false, punch: false, kick: false };

export type Rider = {
  bike: BikeDef;
  s: number; x: number; v: number; vx: number;
  /** vị trí ở bước trước, để vẽ nội suy */
  ps: number; px: number;
  /** độ bền xe còn lại */
  health: number;
  /** thời gian còn nằm đất, 0 là đang chạy */
  down: number;
  /** người văng xa bao nhiêu mét khi ngã */
  thrown: number;
  /** thời gian còn được miễn va chạm sau khi dậy */
  safe: number;
};

export type RaceEvent = { type: 'crash' | 'brush' | 'pothole'; rider: Rider };

export type RaceState = {
  def: RaceDef; track: Track; rng: () => number; time: number;
  player: Rider; vehicles: Vehicle[]; hazards: Hazard[];
  /** sự kiện của bước vừa chạy, cho âm thanh và giao diện */
  events: RaceEvent[];
  result: null | { kind: 'finish' | 'wrecked' };
};

function makeRider(bike: BikeDef, s: number, x: number): Rider {
  return { bike, s, x, v: 0, vx: 0, ps: s, px: x, health: bike.durability, down: 0, thrown: 0, safe: 0 };
}

export function createRace(def: RaceDef, bike: BikeDef, seed: number): RaceState {
  const track = new Track(def), rng = makeRng(seed);
  const st: RaceState = {
    def, track, rng, time: 0, player: makeRider(bike, START_S - 6, 2),
    vehicles: [], hazards: makeHazards(track, rng), events: [], result: null,
  };
  spawnTraffic(st);
  return st;
}

export function crash(st: RaceState, r: Rider) {
  if (r.down > 0) return;
  st.events.push({ type: 'crash', rider: r });
  r.health = Math.max(0, r.health - 10 - r.v * 0.4);
  r.down = FALL_TIME;
  r.thrown = Math.min(14, 2 + r.v * 0.35);
  r.v *= 0.35;
  r.vx = 0;
}

export function moveRider(st: RaceState, r: Rider, input: Input) {
  const { track, def } = st;
  if (r.down > 0) {
    r.v = Math.max(0, r.v - 14 * DT);
    r.s += r.v * DT;
    r.down = Math.max(0, r.down - DT);
    if (r.down === 0) {
      r.v = 0;
      r.safe = 2;
      r.x = Math.max(-track.halfWidth + 1, Math.min(track.halfWidth - 1, r.x));
    }
    return;
  }
  r.safe = Math.max(0, r.safe - DT);
  const p = track.at(r.s);
  let a = input.brake ? -15 : input.gas ? r.bike.accel * (1 - (r.v / r.bike.vmax) ** 2) : -2.5;
  a -= 5 * p.grade;
  const offroad = Math.abs(r.x) > track.halfWidth;
  if (offroad && r.v > r.bike.vmax * 0.5) a -= 12;
  r.v = Math.max(0, r.v + a * DT);

  const grip = r.bike.grip * def.grip;
  const target = input.steer * 9.5 * Math.min(1, r.v / 9);
  r.vx += (target - r.vx) * Math.min(1, 7 * grip * DT);
  const drift = (-p.curve * r.v * r.v * 0.45) / grip;
  r.s += r.v * DT;
  r.x += (r.vx + drift) * DT;

  const wall = track.halfWidth + SIDEWALK - 0.4;
  if (Math.abs(r.x) > wall) {
    r.x = Math.sign(r.x) * wall;
    r.vx = 0;
    if (r.v > 12) r.v -= 25 * DT;
  }
  collide(st, r);
}

const RIDER = { len: 1.8, wid: 0.7 };

function collide(st: RaceState, r: Rider) {
  if (r.safe > 0) return;
  for (const o of st.vehicles) hit(st, r, o.s, o.x, o.v, VEHICLES[o.type]);
  for (const h of st.hazards) {
    if (h.type !== 'pothole') { hit(st, r, h.s, h.x, 0, HAZARDS[h.type]); continue; }
    // đi vào ổ gà: chỉ tính một lần, đúng lúc bánh xe qua tâm
    if (r.ps < h.s && r.s >= h.s && Math.abs(r.x - h.x) < HAZARDS.pothole.wid / 2 && r.v > 12) {
      r.v *= 0.72;
      r.vx += (st.rng() - 0.5) * 10;
      r.health = Math.max(1, r.health - 3);
      st.events.push({ type: 'pothole', rider: r });
    }
  }
}

function hit(st: RaceState, r: Rider, s: number, x: number, v: number, size: { len: number; wid: number }) {
  const ds = r.s - s, dx = r.x - x;
  const depthS = (size.len + RIDER.len) / 2 - Math.abs(ds), depthX = (size.wid + RIDER.wid) / 2 - Math.abs(dx);
  if (r.down > 0 || depthS <= 0 || depthX <= 0) return;
  const closing = (r.v - v) * -Math.sign(ds);
  if (depthX < 0.22) {
    // quẹt hông: bị đẩy ra và chậm lại một chút
    r.x += Math.sign(dx) * depthX;
    r.vx = Math.sign(dx) * 1.5;
    r.v *= 0.985;
    st.events.push({ type: 'brush', rider: r });
  } else if (closing > 7) crash(st, r);
  else {
    // chạm nhẹ: bám theo xe phía trước hoặc bị đẩy tới
    r.v = Math.max(0, v);
    r.s += Math.sign(ds) * depthS;
  }
}

/** Chạy một bước 1/60 giây. */
export function stepRace(st: RaceState, input: Input) {
  st.time += DT;
  st.events.length = 0;
  const { player } = st;
  player.ps = player.s; player.px = player.x;
  stepTraffic(st);
  moveRider(st, player, input);
  if (st.result) return;
  if (player.s >= st.track.finish) st.result = { kind: 'finish' };
  else if (player.health <= 0) st.result = { kind: 'wrecked' };
}
