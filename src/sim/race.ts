import { type BikeDef, DT, type RaceDef, SIDEWALK, START_S } from '../data';
import { makeRng } from './rng';
import { Track } from './track';

export type Input = { steer: number; gas: boolean; brake: boolean; punch: boolean; kick: boolean };
export const NO_INPUT: Input = { steer: 0, gas: false, brake: false, punch: false, kick: false };

export type Rider = {
  bike: BikeDef;
  s: number; x: number; v: number; vx: number;
  /** vị trí ở bước trước, để vẽ nội suy */
  ps: number; px: number;
};

export type RaceState = {
  def: RaceDef; track: Track; rng: () => number; time: number;
  player: Rider;
  result: null | { kind: 'finish' };
};

export function createRace(def: RaceDef, bike: BikeDef, seed: number): RaceState {
  return {
    def, track: new Track(def), rng: makeRng(seed), time: 0,
    player: { bike, s: START_S - 6, x: 2, v: 0, vx: 0, ps: START_S - 6, px: 2 },
    result: null,
  };
}

export function moveRider(st: RaceState, r: Rider, input: Input) {
  const { track, def } = st;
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
}

/** Chạy một bước 1/60 giây. */
export function stepRace(st: RaceState, input: Input) {
  st.time += DT;
  const { player } = st;
  player.ps = player.s; player.px = player.x;
  moveRider(st, player, input);
  if (!st.result && player.s >= st.track.finish) st.result = { kind: 'finish' };
}
