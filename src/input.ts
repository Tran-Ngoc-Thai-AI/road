import type { Input } from './sim/race';

const KEYS: Record<string, string> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyJ: 'punch', KeyK: 'kick',
};

const held = new Set<string>();

addEventListener('keydown', (e) => {
  const action = KEYS[e.code];
  if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
  held.add(e.code);
});
addEventListener('keyup', (e) => held.delete(e.code));
// mất focus thì không nhận được keyup, phải tự thả hết
addEventListener('blur', () => held.clear());

export function readInput(): Input {
  const on = (action: string) => [...held].some((code) => KEYS[code] === action);
  return {
    steer: Number(on('right')) - Number(on('left')),
    gas: on('gas'), brake: on('brake'), punch: on('punch'), kick: on('kick'),
  };
}
