import {
  ATTACK_REACH_S, ATTACKS, type AttackType, type BikeDef, BOOST, COP, DT, FALL_TIME, HAZARDS, KMH, MAX_STAMINA, type RaceDef, RIVALS, SIDEWALK, START_S, STYLE, VEHICLES, WEAPONS, type WeaponType, WINDUP,
} from '../data';
import { type Hazard, copInput, hazardsBetween, makeHazards, rivalInput, spawnTraffic, stepTraffic, type Vehicle } from './ai';
import { makeRng } from './rng';
import { Track } from './track';

export type Input = { steer: number; gas: boolean; brake: boolean; punch: boolean; kick: boolean; boost?: boolean };
export const NO_INPUT: Input = { steer: 0, gas: false, brake: false, punch: false, kick: false };

export type Rider = {
  name: string; aggression: number;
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
  /** sức chịu đòn, hết thì ngã */
  stamina: number;
  /** thời gian còn loạng choạng vì bị đá, đụng gì cũng ngã */
  kicked: number;
  /** người vừa đá mình */
  kicker: Rider | null;
  /** thời gian còn tính là vừa chạm xe khác, để quẹt hông không được thưởng lách sát */
  touched: number;
  /** thanh Vọt, từ 0 đến 1; chỉ người chơi dùng */
  boost: number; boosting: boolean;
  cooldown: number;
  /** đòn đang ra, side -1 là bên trái; t đếm lên từ 0 để vẽ */
  attack: null | { type: AttackType; side: number; t: number };
  /** vũ khí đang cầm và số cú trúng còn lại */
  weapon: null | { type: WeaponType; uses: number };
  /** thời gian còn giơ vũ khí trước khi đánh xuống, 0 là không giơ */
  windup: number;
  finishedAt: number | null;
};

export type RaceEvent = {
  type: 'crash' | 'brush' | 'pothole' | 'swing' | 'hit' | 'windup' | 'steal' | 'break' | 'near' | 'down' | 'go' | 'siren' | 'escaped' | 'busted'; rider: Rider;
  /** với 'hit' và 'swing': người đánh và vũ khí đã dùng */
  by?: Rider; weapon?: WeaponType;
  /** với 'near' và 'down': tiền thưởng vừa cộng */
  money?: number;
};

export type Cop = { rider: Rider; at: number; phase: 'wait' | 'chase' | 'gone'; time: number };

export type RaceState = {
  def: RaceDef; track: Track; rng: () => number;
  /** âm là đang đếm ngược */
  time: number;
  player: Rider; rivals: Rider[]; cops: Cop[];
  /** cảnh sát đã áp sát được bao lâu */
  bust: number;
  /** tiền thưởng chơi táo bạo, chỉ nhận khi về đích */
  bonus: number;
  vehicles: Vehicle[]; hazards: Hazard[];
  /** sự kiện của bước vừa chạy, cho âm thanh và giao diện */
  events: RaceEvent[];
  result: null | { kind: 'finish'; place: number } | { kind: 'wrecked' } | { kind: 'busted' };
};

function makeRider(name: string, bike: BikeDef, s: number, x: number, aggression = 0): Rider {
  return {
    name, aggression, bike, s, x, v: 0, vx: 0, ps: s, px: x, health: bike.durability, down: 0, thrown: 0, safe: 0,
    stamina: MAX_STAMINA, kicked: 0, kicker: null, touched: 0, boost: 0, boosting: false, cooldown: 0, attack: null, weapon: null, windup: 0, finishedAt: null,
  };
}

export function createRace(def: RaceDef, bike: BikeDef, seed: number): RaceState {
  const track = new Track(def), rng = makeRng(seed);
  const st: RaceState = {
    def, track, rng, time: -3, player: makeRider('Bạn', bike, START_S - 6, 2),
    rivals: RIVALS.map((r, i) => makeRider(r.name, {
      ...bike, id: 'rival', vmax: def.rivalV * (0.95 + 0.015 * i), accel: 8.5, grip: 1.1,
    }, START_S + i * 2.5, i % 2 ? 1.8 : 4.6, r.aggression)),
    cops: def.cops.map((f) => ({
      at: START_S + track.length * f, phase: 'wait', time: 0,
      rider: makeRider('Cảnh sát', { ...bike, id: 'cop', vmax: def.copV, accel: 11, grip: 1.3 }, 0, 2, 0.6),
    })),
    bust: 0, bonus: 0,
    vehicles: [], hazards: makeHazards(track, rng), events: [], result: null,
  };
  st.player.boost = BOOST.start;
  const fierce = [...st.rivals].sort((a, b) => b.aggression - a.aggression);
  def.weapons.forEach((type, i) => { fierce[i].weapon = { type, uses: WEAPONS[type].uses }; });
  spawnTraffic(st);
  return st;
}

/** Người chơi vừa làm một pha táo bạo: nạp Vọt và cộng tiền tới mức tối đa của chặng. */
function reward(st: RaceState, type: 'near' | 'down', rider: Rider) {
  if (st.result) return;
  const money = Math.min(STYLE[type], st.def.prizes[0] * STYLE.cap - st.bonus);
  st.bonus += money;
  charge(st.player, BOOST[type]);
  st.events.push({ type, rider, money });
}
const charge = (r: Rider, k: number) => { r.boost = Math.min(1, r.boost + k); };

/** by: người đánh ngã, bỏ trống là tự ngã. */
export function crash(st: RaceState, r: Rider, by?: Rider | null) {
  if (r.down > 0) return;
  if (by === st.player && st.rivals.includes(r)) reward(st, 'down', r);
  st.events.push({ type: 'crash', rider: r });
  r.health = Math.max(0, r.health - 10 - r.v * 0.4);
  r.down = FALL_TIME;
  r.thrown = Math.min(14, 2 + r.v * 0.35);
  r.v *= 0.35;
  r.vx = 0;
  r.kicked = 0;
  r.attack = null;
  r.weapon = null;
  r.windup = 0;
  r.boost /= 2;
  r.boosting = false;
}

const riders = (st: RaceState) => [st.player, ...st.rivals, ...st.cops.filter((c) => c.phase !== 'wait').map((c) => c.rider)];

/** Đối thủ gần nhất trong tầm đánh, hoặc null. */
export function targetOf(st: RaceState, r: Rider, reach: number): Rider | null {
  let best: Rider | null = null, bestD = Infinity;
  for (const o of riders(st)) {
    const ds = Math.abs(o.s - r.s), dx = Math.abs(o.x - r.x);
    if (o === r || o.down > 0 || o.safe > 0 || ds > ATTACK_REACH_S || dx > reach || ds + dx >= bestD) continue;
    best = o; bestD = ds + dx;
  }
  return best;
}

function stepAttack(st: RaceState, r: Rider, input: Input) {
  r.cooldown = Math.max(0, r.cooldown - DT);
  if (r.attack && (r.attack.t += DT) > 0.35) r.attack = null;
  if (r.windup > 0) {
    r.windup = Math.max(0, r.windup - DT);
    if (r.windup === 0) strike(st, r, 'punch');
    return;
  }
  const type = input.kick ? 'kick' : input.punch ? 'punch' : null;
  if (!type || r.cooldown > 0 || r.down > 0) return;
  // đối thủ phải giơ vũ khí lên trước, người chơi thì đánh ngay
  if (type === 'punch' && r.weapon && r !== st.player) {
    r.windup = WINDUP;
    st.events.push({ type: 'windup', rider: r });
  } else strike(st, r, type);
}

/** Tầm đánh của cú đấm, tính cả vũ khí đang cầm. */
export const punchReach = (r: Rider) => (r.weapon ? WEAPONS[r.weapon.type] : ATTACKS.punch).reach;

function strike(st: RaceState, r: Rider, type: AttackType) {
  const held = type === 'punch' ? r.weapon : null, weapon = held?.type;
  const a = weapon ? WEAPONS[weapon] : ATTACKS[type], o = targetOf(st, r, a.reach);
  const side = o ? Math.sign(o.x - r.x) || 1 : 1;
  r.cooldown = a.cooldown;
  r.attack = { type, side, t: 0 };
  st.events.push({ type: 'swing', rider: r, weapon });
  if (!o) return;
  o.stamina -= a.damage;
  o.vx += side * a.push;
  if (type === 'kick') { o.kicked = 0.5; o.kicker = r; }
  if (r === st.player) charge(r, BOOST.hit);
  st.events.push({ type: 'hit', rider: o, by: r, weapon });
  if (held && --held.uses <= 0) {
    r.weapon = null;
    st.events.push({ type: 'break', rider: r, weapon });
  }
  // đấm đúng lúc đang giơ, hoặc đánh ngã, thì giật được vũ khí
  if (r === st.player && o.weapon && (o.stamina <= 0 || (o.windup > 0 && type === 'punch'))) {
    const { type: got } = o.weapon;
    r.weapon = { type: got, uses: WEAPONS[got].uses };
    o.weapon = null;
    o.windup = 0;
    st.events.push({ type: 'steal', rider: r, weapon: got });
  }
  if (o.stamina <= 0) crash(st, o, r);
}

/** Hai tay đua chạm nhau thì đẩy nhau ra, không ngã. */
function separate(st: RaceState) {
  const all = riders(st);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], dx = b.x - a.x;
    if (a.down > 0 || b.down > 0 || Math.abs(a.s - b.s) > 1.7 || Math.abs(dx) > 0.75) continue;
    const push = ((0.75 - Math.abs(dx)) / 2) * (Math.sign(dx) || 1);
    a.x -= push; b.x += push;
  }
}

/** Thứ hạng hiện tại của người chơi, 1 là dẫn đầu. */
export function placeOf(st: RaceState): number {
  const { player } = st;
  return 1 + st.rivals.filter((r) => (r.finishedAt !== null ? player.finishedAt === null || r.finishedAt < player.finishedAt : player.finishedAt === null && r.s > player.s)).length;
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
      r.stamina = Math.max(r.stamina, MAX_STAMINA * 0.7);
      r.x = Math.max(-track.halfWidth + 1, Math.min(track.halfWidth - 1, r.x));
    }
    return;
  }
  r.safe = Math.max(0, r.safe - DT);
  r.kicked = Math.max(0, r.kicked - DT);
  r.stamina = Math.min(MAX_STAMINA, r.stamina + 3 * DT);
  r.touched = Math.max(0, r.touched - DT);
  const p = track.at(r.s);
  const boosting = r.boosting = !!input.boost && !input.brake && r.boost > 0, vmax = r.bike.vmax * (boosting ? BOOST.vmax : 1);
  if (boosting) r.boost = Math.max(0, r.boost - DT / BOOST.seconds);
  let a = input.brake ? -15 : input.gas || boosting ? r.bike.accel * (boosting ? BOOST.accel : 1) * (1 - (r.v / vmax) ** 2) : -2.5;
  a -= 5 * p.grade;
  const offroad = Math.abs(r.x) > track.halfWidth;
  if (offroad && r.v > r.bike.vmax * 0.5) a -= 12;
  r.v = Math.max(0, r.v + a * DT);

  const grip = r.bike.grip * def.grip;
  // đứng yên vẫn dắt xe sang ngang được, nếu không sẽ kẹt mãi trước rào chắn
  const target = input.steer * 9.5 * Math.min(1, Math.max(0.25, r.v / 9));
  // đang loạng choạng thì gần như không lái được
  r.vx += (target - r.vx) * Math.min(1, (r.kicked > 0 ? 1.5 : 7) * grip * DT);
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
  for (const o of st.vehicles) {
    hit(st, r, o.s, o.x, o.v, VEHICLES[o.type]);
    if (r !== st.player || r.down > 0 || r.touched > 0 || (r.ps < o.ps) === (r.s < o.s) || Math.abs(r.v - o.v) < STYLE.speed) continue;
    const gap = Math.abs(r.x - o.x) - (VEHICLES[o.type].wid + RIDER.wid) / 2;
    if (gap > 0 && gap < STYLE.gap) reward(st, 'near', r);
  }
  for (const h of hazardsBetween(st.hazards, r.s - 8, r.s + 8)) {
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
  r.touched = 0.5;
  if (r.kicked > 0) crash(st, r, r.kicker);
  else if (depthX < 0.22) {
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

function stepCops(st: RaceState) {
  const { player } = st;
  let close = false;
  for (const c of st.cops) {
    const r = c.rider;
    if (c.phase === 'wait' && player.s >= c.at) {
      c.phase = 'chase';
      r.s = r.ps = player.s - COP.spawnBehind;
      r.x = r.px = -player.x * 0.5;
      r.v = Math.min(r.bike.vmax, Math.max(player.v, 15));
      r.safe = 1;
      st.events.push({ type: 'siren', rider: r });
    }
    if (c.phase !== 'chase') continue;
    c.time += DT;
    const ds = Math.abs(r.s - player.s);
    if (ds > COP.loseDistance || (c.time > COP.patience && ds > COP.range)) {
      c.phase = 'gone';
      st.events.push({ type: 'escaped', rider: r });
    } else if (r.down === 0 && ds < COP.range && Math.abs(r.x - player.x) < COP.range) close = true;
  }
  const helpless = player.down > 0 || player.v < COP.slow;
  st.bust = close && helpless ? st.bust + DT : 0;
}

/** Chạy một bước 1/60 giây. */
export function stepRace(st: RaceState, input: Input) {
  const before = st.time;
  st.time += DT;
  st.events.length = 0;
  const { player, rivals, track } = st;
  for (const r of riders(st)) { r.ps = r.s; r.px = r.x; }
  stepTraffic(st);
  if (st.time < 0) return;
  if (!st.result) stepCops(st);
  if (before < 0) st.events.push({ type: 'go', rider: player });
  for (const r of riders(st)) {
    const cmd = r === player ? input : r.bike.id === 'cop' ? copInput(st, r) : rivalInput(st, r);
    stepAttack(st, r, cmd);
    moveRider(st, r, cmd);
  }
  separate(st);
  for (const r of rivals) if (r.finishedAt === null && r.s >= track.finish) r.finishedAt = st.time;
  if (st.result) return;
  if (player.health <= 0) st.result = { kind: 'wrecked' };
  else if (st.bust >= COP.bustTime) {
    st.result = { kind: 'busted' };
    st.events.push({ type: 'busted', rider: player });
  } else if (player.s >= track.finish) {
    st.result = { kind: 'finish', place: placeOf(st) };
    player.finishedAt = st.time;
  }
}

export const kmh = (v: number) => Math.round(v / KMH);
