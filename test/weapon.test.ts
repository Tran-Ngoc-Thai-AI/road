import { expect, test } from 'vitest';
import { ATTACKS, BIKES, MAX_STAMINA, RACES, WEAPONS, type WeaponType, WINDUP } from '../src/data';
import { crash, createRace, type Input, NO_INPUT, stepRace } from '../src/sim/race';

/** Người chơi ở x=0 và một đối thủ cầm vũ khí chạy song song bên phải. */
function duel(type: WeaponType = 'dep', dx = 1.3) {
  const st = createRace(RACES[0], BIKES[0], 1);
  st.vehicles = []; st.hazards = []; st.rivals.length = 1; st.time = 0;
  const [foe] = st.rivals;
  foe.aggression = 0;
  foe.weapon = { type, uses: WEAPONS[type].uses };
  Object.assign(st.player, { s: 200, x: 0, v: 20 });
  Object.assign(foe, { s: 200, x: dx, v: 20 });
  return { st, foe };
}
const step = (st: ReturnType<typeof duel>['st'], input: Partial<Input> = {}, n = 1) => {
  const seen: string[] = [];
  for (let i = 0; i < n; i++) { stepRace(st, { ...NO_INPUT, ...input }); seen.push(...st.events.map((e) => e.type)); }
  return seen;
};
const armed = (st: ReturnType<typeof duel>['st'], type: WeaponType) => { st.player.weapon = { type, uses: WEAPONS[type].uses }; };

test('mỗi chặng phát đủ vũ khí, người chơi và cảnh sát tay không', () => {
  RACES.forEach((race, i) => {
    const st = createRace(race, BIKES[0], 1);
    expect(st.rivals.filter((r) => r.weapon).length).toBe(i + 2);
    expect([st.player, ...st.cops.map((c) => c.rider)].every((r) => r.weapon === null)).toBe(true);
  });
});
test('đấm trúng lúc đối thủ đang giơ thì giật được, và đòn của họ bị hủy', () => {
  const { st, foe } = duel('choi');
  foe.windup = WINDUP;
  expect(step(st, { punch: true })).toContain('steal');
  expect(st.player.weapon).toEqual({ type: 'choi', uses: WEAPONS.choi.uses });
  expect(foe.weapon).toBeNull();
  step(st, {}, 60);
  expect(st.player.stamina).toBe(MAX_STAMINA);
});
test('đấm lúc họ không giơ, hoặc chỉ đá, thì không giật được', () => {
  const calm = duel();
  step(calm.st, { punch: true });
  const kicked = duel();
  kicked.foe.windup = WINDUP;
  step(kicked.st, { kick: true });
  for (const { st, foe } of [calm, kicked]) {
    expect(foe.stamina).toBeLessThan(MAX_STAMINA);
    expect([st.player.weapon, foe.weapon?.type]).toEqual([null, 'dep']);
  }
});
test('đánh ngã thì lấy được vũ khí, đổi món đang cầm', () => {
  const { st, foe } = duel('chao');
  armed(st, 'dep');
  foe.stamina = 5;
  step(st, { punch: true });
  expect(foe.down).toBeGreaterThan(0);
  expect(st.player.weapon).toEqual({ type: 'chao', uses: WEAPONS.chao.uses });
});
test('đối thủ giơ đủ lâu mới đánh; đứng yên thì trúng, né ra xa thì trượt', () => {
  for (const dodge of [false, true]) {
    const { st, foe } = duel('chao');
    st.rng = () => 0; // cứ thấy người chơi trong tầm là ra đòn
    foe.aggression = 0.01;
    expect(step(st)).toContain('windup');
    expect(st.player.stamina).toBe(MAX_STAMINA);
    if (dodge) st.player.x = -4;
    const seen = step(st, {}, Math.ceil(WINDUP * 60) + 1);
    expect(seen).toContain('swing');
    expect(seen.includes('hit')).toBe(!dodge);
    expect(st.player.stamina < MAX_STAMINA - WEAPONS.chao.damage + 5).toBe(!dodge);
  }
});
test('chổi với tới chỗ tay không với tới', () => {
  const dx = (ATTACKS.punch.reach + WEAPONS.choi.reach) / 2;
  const bare = duel('dep', dx), broom = duel('dep', dx);
  armed(broom.st, 'choi');
  step(bare.st, { punch: true }); step(broom.st, { punch: true });
  expect(bare.foe.stamina).toBe(MAX_STAMINA);
  expect(broom.foe.stamina).toBeLessThan(MAX_STAMINA - 20);
});
test('hết số cú trúng thì gãy, đánh trượt không tính', () => {
  const { st, foe } = duel();
  foe.weapon = null;
  armed(st, 'chao');
  foe.x = 6;
  step(st, { punch: true });
  expect(st.player.weapon?.uses).toBe(WEAPONS.chao.uses);
  let broke = 0;
  for (let i = 0; i < WEAPONS.chao.uses; i++) {
    Object.assign(foe, { x: st.player.x + 1.3, s: st.player.s, vx: 0, stamina: MAX_STAMINA });
    st.player.cooldown = 0;
    broke += step(st, { punch: true }).filter((e) => e === 'break').length;
  }
  expect([broke, st.player.weapon]).toEqual([1, null]);
});
test('ngã thì mất vũ khí và đòn đang giơ', () => {
  const { st, foe } = duel();
  armed(st, 'choi');
  foe.windup = WINDUP;
  crash(st, st.player); crash(st, foe);
  expect([st.player.weapon, foe.weapon, foe.windup]).toEqual([null, null, 0]);
});
