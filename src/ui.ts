import { MAX_STAMINA, START_S } from './data';
import { kmh, placeOf, type RaceState, targetOf } from './sim/race';

export const root = document.querySelector<HTMLDivElement>('#ui')!;

export const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

/** Thông tin trên màn hình khi đua. Chỉ ghi vào DOM khi giá trị đổi. */
export class Hud {
  private el = document.createElement('div');
  private cache = new Map<string, string>();
  private toastUntil = 0;

  constructor(st: RaceState) {
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="place"><b data-k="place"></b><span>/${st.rivals.length + 1}</span></div>
      <div class="route"><i class="me" data-k="me"></i>${st.rivals.map((_, i) => `<i data-k="r${i}"></i>`).join('')}</div>
      <div class="bars">
        <label>Sức <span class="bar"><i class="stamina" data-k="stamina"></i></span></label>
        <label>Xe <span class="bar"><i class="health" data-k="health"></i></span></label>
      </div>
      <div class="foe" data-k="foeBox"><span data-k="foe"></span><span class="bar"><i class="stamina" data-k="foeBar"></i></span></div>
      <div class="speed"><b data-k="speed"></b><span>km/h</span></div>
      <div class="cop" data-k="copBox"><span data-k="cop"></span></div>
      <div class="big" data-k="big" role="status"></div>`;
    root.append(this.el);
  }

  private set(key: string, value: string, prop: 'text' | 'width' | 'left' | 'opacity' = 'text') {
    if (this.cache.get(key + prop) === value) return;
    this.cache.set(key + prop, value);
    const el = this.el.querySelector<HTMLElement>(`[data-k="${key}"]`)!;
    if (prop === 'text') el.textContent = value;
    else el.style[prop] = value;
  }

  toast(text: string, seconds = 1.4) {
    this.set('big', text);
    this.toastUntil = performance.now() + seconds * 1000;
  }

  update(st: RaceState) {
    const { player: p, track } = st;
    const pct = (v: number) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
    const along = (s: number) => `${(Math.max(0, Math.min(1, (s - START_S) / track.length)) * 100).toFixed(1)}%`;
    this.set('place', String(placeOf(st)));
    this.set('speed', String(kmh(p.v)));
    this.set('stamina', pct(p.stamina / MAX_STAMINA), 'width');
    this.set('health', pct(p.health / p.bike.durability), 'width');
    this.set('me', along(p.s), 'left');
    st.rivals.forEach((r, i) => this.set(`r${i}`, along(r.s), 'left'));
    const foe = p.down > 0 ? null : targetOf(st, p, 4);
    this.set('foeBox', foe ? '1' : '0', 'opacity');
    if (foe) { this.set('foe', foe.name); this.set('foeBar', pct(foe.stamina / MAX_STAMINA), 'width'); }

    const cop = st.cops.filter((c) => c.phase === 'chase').map((c) => p.s - c.rider.s).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    this.set('copBox', cop === undefined ? '0' : '1', 'opacity');
    if (cop !== undefined) this.set('cop', st.bust > 0 ? 'SẮP BỊ BẮT!' : `Cảnh sát ${cop >= 0 ? 'sau' : 'trước'} ${Math.round(Math.abs(cop))} m`);

    if (st.time < 0) this.toast(String(Math.ceil(-st.time)), 0.2);
    else if (performance.now() > this.toastUntil) this.set('big', '');
  }

  remove() { this.el.remove(); }
}
