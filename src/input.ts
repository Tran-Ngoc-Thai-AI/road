import type { Input } from './sim/race';

export type Action = 'left' | 'right' | 'gas' | 'brake' | 'punch' | 'kick' | 'boost';

const KEYS: Record<string, Action> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyJ: 'punch', KeyK: 'kick', KeyL: 'boost',
};

/** Các nút đang giữ. Mỗi phím hay ngón tay là một nguồn, giữ tối đa một nút. */
export class Controls {
  private held = new Map<string, Action>();
  /** trên cảm ứng thì ga tự động, chỉ nhả khi phanh */
  autoGas = false;

  press(source: string, action: Action) { this.held.set(source, action); }
  release(source: string) { this.held.delete(source); }
  clear() { this.held.clear(); }

  read(): Input {
    const on = new Set(this.held.values()), brake = on.has('brake');
    return {
      steer: Number(on.has('right')) - Number(on.has('left')),
      gas: on.has('gas') || (this.autoGas && !brake), brake, punch: on.has('punch'), kick: on.has('kick'),
      ...(on.has('boost') && { boost: true }),
    };
  }
}

export const controls = new Controls();

export function bindKeyboard() {
  addEventListener('keydown', (e) => {
    const action = KEYS[e.code];
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    controls.autoGas = false;
    controls.press(e.code, action);
  });
  addEventListener('keyup', (e) => controls.release(e.code));
  // mất focus thì không nhận được keyup, phải tự thả hết
  addEventListener('blur', () => controls.clear());
}

/** Nút cảm ứng: ngón tay trượt từ nút này sang nút kia vẫn ăn. */
export function bindTouch(pad: HTMLElement) {
  const track = (e: PointerEvent) => {
    const source = `ngon-${e.pointerId}`;
    const btn = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-touch]');
    if (btn) controls.press(source, btn.dataset.touch as Action); else controls.release(source);
    paint();
  };
  const end = (e: PointerEvent) => { controls.release(`ngon-${e.pointerId}`); paint(); };
  const paint = () => {
    const i = controls.read(), on: Record<string, boolean> = { left: i.steer < 0, right: i.steer > 0, brake: i.brake, punch: i.punch, kick: i.kick, boost: !!i.boost };
    pad.querySelectorAll<HTMLElement>('[data-touch]').forEach((b) => b.classList.toggle('on', on[b.dataset.touch!]));
  };
  pad.addEventListener('pointerdown', (e) => { controls.autoGas = true; track(e); });
  pad.addEventListener('pointermove', (e) => { if (e.buttons) track(e); });
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
}
