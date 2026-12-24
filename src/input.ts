import type { Input } from './sim/race';

export type Action = 'left' | 'right' | 'gas' | 'brake' | 'punch' | 'kick' | 'boost';

const KEYS: Record<string, Action> = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyJ: 'punch', KeyK: 'kick', KeyL: 'boost',
};

/** Trượt ngón cái dx điểm ảnh thì bẻ lái bao nhiêu, từ -1 đến 1: gần gốc thì nhẹ, SLIDE điểm là hết cỡ. */
const SLIDE = 60, DEAD = 4;
export function slideSteer(dx: number) {
  const k = Math.min(1, Math.max(0, Math.abs(dx) - DEAD) / (SLIDE - DEAD));
  return Math.sign(dx) * k ** 1.4;
}

/** Các nút đang giữ. Mỗi phím hay ngón tay là một nguồn, giữ tối đa một nút. */
export class Controls {
  private held = new Map<string, Action>();
  /** trên cảm ứng thì ga tự động, chỉ nhả khi phanh */
  autoGas = false;
  /** lái bằng vùng trượt, -1 đến 1 */
  slide = 0;

  press(source: string, action: Action) { this.held.set(source, action); }
  release(source: string) { this.held.delete(source); }
  clear() { this.held.clear(); this.slide = 0; }

  read(): Input {
    const on = new Set(this.held.values()), brake = on.has('brake');
    return {
      steer: Math.max(-1, Math.min(1, Number(on.has('right')) - Number(on.has('left')) + this.slide)),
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

/** Vùng trượt để lái, và các nút: ngón tay trượt từ nút này sang nút kia vẫn ăn. */
export function bindTouch(pad: HTMLElement) {
  const zone = pad.querySelector<HTMLElement>('.steer')!, knob = zone.querySelector<HTMLElement>('i')!;
  let finger = -1, origin = 0;
  const slide = (x: number) => {
    // trượt quá tầm thì gốc đi theo ngón, để đổi hướng là ăn ngay
    origin = Math.max(x - SLIDE, Math.min(x + SLIDE, origin));
    controls.slide = slideSteer(x - origin);
    knob.style.transform = `translateX(${x - origin}px)`;
  };
  const drop = () => { finger = -1; controls.slide = 0; knob.style.transform = ''; };
  const track = (e: PointerEvent) => {
    const source = `ngon-${e.pointerId}`;
    const btn = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-touch]');
    if (btn) controls.press(source, btn.dataset.touch as Action); else controls.release(source);
    paint();
  };
  const end = (e: PointerEvent) => { if (e.pointerId === finger) return drop(); controls.release(`ngon-${e.pointerId}`); paint(); };
  const paint = () => {
    const i = controls.read(), on: Record<string, boolean> = { brake: i.brake, punch: i.punch, kick: i.kick, boost: !!i.boost };
    pad.querySelectorAll<HTMLElement>('[data-touch]').forEach((b) => b.classList.toggle('on', on[b.dataset.touch!]));
  };
  pad.addEventListener('pointerdown', (e) => { controls.autoGas = true; if (!zone.contains(e.target as Node)) return track(e); finger = e.pointerId; origin = e.clientX; slide(origin); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === finger) slide(e.clientX); else if (e.buttons) track(e); });
  pad.addEventListener('pointerup', end);
  pad.addEventListener('pointercancel', end);
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
}
