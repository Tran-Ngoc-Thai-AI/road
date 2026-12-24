import { BIKES, MAX_STAMINA, RACES, START_S, WEAPONS } from './data';
import { bindTouch } from './input';
import type { Outcome, Save } from './save';
import { kmh, placeOf, type RaceState, targetOf } from './sim/race';

export const root = document.querySelector<HTMLDivElement>('#ui')!;

export const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

/** Thông tin trên màn hình khi đua. Chỉ ghi vào DOM khi giá trị đổi. */
export class Hud {
  private el = document.createElement('div');
  private cache = new Map<string, string>();
  private toastUntil = 0;
  private praiseUntil = 0;
  private hintUntil = 0;

  constructor(st: RaceState, onPause: () => void) {
    this.el.className = 'hud';
    this.el.innerHTML = `
      <div class="rush" data-k="rush"></div>
      <div class="place"><b data-k="place"></b><span>/${st.rivals.length + 1}</span></div>
      <div class="route"><i class="me" data-k="me"></i>${st.rivals.map((_, i) => `<i data-k="r${i}"></i>`).join('')}</div>
      <div class="bars">
        <label>Sức <span class="bar"><i class="stamina" data-k="stamina"></i></span></label>
        <label>Xe <span class="bar"><i class="health" data-k="health"></i></span></label>
        <label>Vọt <span class="bar"><i class="boost" data-k="boost"></i></span></label>
        <div class="arm" data-k="armBox"><b data-k="arm"></b></div>
      </div>
      <div class="foe" data-k="foeBox"><span data-k="foe"></span><span class="bar"><i class="stamina" data-k="foeBar"></i></span></div>
      <div class="speed"><b data-k="speed"></b><span>km/h</span></div>
      <div class="cop" data-k="copBox"><span data-k="cop"></span></div>
      <button class="pause-btn" data-k="pause" aria-label="Tạm dừng"><i></i><i></i></button>
      <div class="pad">
        <div class="steer" role="group" aria-label="Kéo ngang để lái"><span class="stick"><i></i></span></div>
        <div class="acts4"><button data-touch="boost">Vọt</button><button data-touch="punch">Đấm</button><button data-touch="brake">Thắng</button><button data-touch="kick">Đá</button></div>
      </div>
      <div class="praise" data-k="praise"></div>
      <div class="hint" data-k="hintBox" role="status"><span data-k="hint"></span></div>
      <div class="big" data-k="big" role="status"></div>`;
    root.append(this.el);
    this.el.querySelector('.pause-btn')!.addEventListener('click', onPause);
    bindTouch(this.el.querySelector<HTMLElement>('.pad')!);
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

  /** Dòng nhỏ khen một pha vừa xong, kèm tiền thưởng nếu có. */
  praise(text: string, money = 0) {
    this.set('praise', money > 0 ? `${text} +${vnd(money)}` : text);
    this.praiseUntil = performance.now() + 1100;
  }

  hint(text: string) {
    this.set('hint', text);
    this.set('hintBox', '1', 'opacity');
    this.hintUntil = performance.now() + 2800;
  }

  update(st: RaceState) {
    const { player: p, track } = st;
    const pct = (v: number) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
    const along = (s: number) => `${(Math.max(0, Math.min(1, (s - START_S) / track.length)) * 100).toFixed(1)}%`;
    this.set('place', String(placeOf(st)));
    this.set('speed', String(kmh(p.v)));
    this.set('stamina', pct(p.stamina / MAX_STAMINA), 'width');
    this.set('health', pct(p.health / p.bike.durability), 'width');
    this.set('boost', pct(p.boost), 'width');
    this.set('rush', p.boosting ? '1' : '0', 'opacity');
    this.set('me', along(p.s), 'left');
    st.rivals.forEach((r, i) => this.set(`r${i}`, along(r.s), 'left'));
    const foe = p.down > 0 ? null : targetOf(st, p, 4);
    this.set('armBox', p.weapon ? '1' : '0', 'opacity');
    if (p.weapon) this.set('arm', `${WEAPONS[p.weapon.type].name} ×${p.weapon.uses}`);
    this.set('foeBox', foe ? '1' : '0', 'opacity');
    if (foe) { this.set('foe', foe.windup > 0 ? `${foe.name} đang vung!` : foe.weapon ? `${foe.name} · ${WEAPONS[foe.weapon.type].name}` : foe.name); this.set('foeBar', pct(foe.stamina / MAX_STAMINA), 'width'); }

    const cop = st.cops.filter((c) => c.phase === 'chase').map((c) => p.s - c.rider.s).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    this.set('copBox', cop === undefined ? '0' : '1', 'opacity');
    if (cop !== undefined) this.set('cop', st.bust > 0 ? 'SẮP BỊ BẮT!' : `Cảnh sát ${cop >= 0 ? 'sau' : 'trước'} ${Math.round(Math.abs(cop))} m`);

    if (st.time < 0) this.toast(String(Math.ceil(-st.time)), 0.2);
    else if (performance.now() > this.toastUntil) this.set('big', '');
    if (performance.now() > this.praiseUntil) this.set('praise', '');
    if (performance.now() > this.hintUntil) this.set('hintBox', '0', 'opacity');
  }

  remove() { this.el.remove(); }
}

/** Hiện một màn hình menu. Nút có data-act="tên:tham số" sẽ gọi actions.tên(tham số). */
export function showScreen(name: string, html: string, actions: Record<string, (arg: string) => void>) {
  hideScreen();
  const el = document.createElement('div');
  el.className = `screen ${name}`;
  el.innerHTML = html;
  el.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!btn) return;
    const [act, arg = ''] = btn.dataset.act!.split(':');
    actions[act](arg);
  });
  root.append(el);
  (el.querySelector<HTMLElement>('.primary') ?? el.querySelector<HTMLElement>('button:not([disabled])'))?.focus({ preventScroll: true });
}
export function hideScreen() { root.querySelector('.screen')?.remove(); }

const wallet = (s: Save) => `<p class="wallet">Trong ví <b>${vnd(s.money)}</b></p>`;
const TIMES = { morning: 'Sáng', rain: 'Chiều mưa', night: 'Đêm' };

export const homeHtml = (s: Save, high: boolean) => `
  <header><h1>Quái Xế <em>Sài Gòn</em></h1>${wallet(s)}</header>
  <section class="cards">${RACES.map((r, i) => {
    const locked = i >= s.unlocked, best = s.best[r.id], next = i === s.unlocked - 1;
    return `<button class="card ${r.time} ${next ? 'primary' : ''}" data-act="race:${i}" ${locked ? 'disabled' : ''}>
      <small>${TIMES[r.time]} · ${r.segments.reduce((a, g) => a + g.len, 0) / 1000} km</small>
      <strong>${r.name}</strong>
      <span>${locked ? `Về top 3 ở ${RACES[i - 1].name} để mở` : r.desc}</span>
      <b>${locked ? 'Chưa mở' : best ? `Tốt nhất: hạng ${best}` : `Hạng 1 được ${vnd(r.prizes[0])}`}</b>
    </button>`;
  }).join('')}</section>
  <footer>
    <button data-act="shop">Tiệm xe</button>
    <button data-act="mute" aria-pressed="${s.muted}">${s.muted ? 'Bật tiếng' : 'Tắt tiếng'}</button>
    <button data-act="quality:${high ? 'low' : 'high'}">Đồ họa: ${high ? 'Cao' : 'Thấp'}</button>
    <p class="keys"><kbd>W</kbd> ga <kbd>S</kbd> thắng <kbd>A</kbd><kbd>D</kbd> lái <kbd>J</kbd> đấm <kbd>K</kbd> đá <kbd>L</kbd> vọt <kbd>Esc</kbd> tạm dừng</p>
  </footer>`;

const stat = (label: string, v: number) => `<label>${label}<span class="bar"><i class="stamina" style="width:${Math.round(v * 100)}%"></i></span></label>`;
export const shopHtml = (s: Save, photos: Record<string, string>) => `
  <header><h1>Tiệm xe</h1>${wallet(s)}</header>
  <section class="cards">${BIKES.map((b) => {
    const owned = s.bikes.includes(b.id), riding = s.bike === b.id;
    const top = BIKES.at(-1)!;
    return `<div class="card bike" style="--xe:#${b.color.toString(16).padStart(6, '0')}">
      <img src="${photos[b.id]}" alt="" width="640" height="400">
      <strong>${b.name}</strong><span>${b.desc}</span>
      <div class="stats">${stat('Tốc độ', b.vmax / top.vmax)}${stat('Tăng tốc', b.accel / top.accel)}${stat('Độ bám', b.grip / top.grip)}${stat('Độ bền', b.durability / top.durability)}</div>
      ${riding ? '<button disabled>Đang chạy</button>' : owned ? `<button data-act="ride:${b.id}">Lấy xe này</button>`
        : `<button data-act="buy:${b.id}" ${s.money < b.price ? 'disabled' : ''}>${s.money < b.price ? `Thiếu ${vnd(b.price - s.money)}` : `Mua ${vnd(b.price)}`}</button>`}
    </div>`;
  }).join('')}</section>
  <footer><button class="primary" data-act="home">Chọn chặng</button></footer>`;

export const loadingHtml = () => '<div class="panel"><h2>Đang dắt xe ra…</h2></div>';
export const loadErrorHtml = () => `
  <div class="panel"><h2>Chưa tải được hình</h2><p>Kiểm tra mạng rồi thử lại nhé.</p>
    <button class="primary" data-act="reload">Tải lại</button>
  </div>`;

export const pauseHtml = () => `
  <div class="panel"><h2>Tạm dừng</h2>
    <button class="primary" data-act="resume">Chạy tiếp</button><button data-act="retry">Chạy lại từ đầu</button><button data-act="home">Bỏ cuộc</button>
  </div>`;

export function resultHtml(o: Outcome, raceIndex: number, result: NonNullable<RaceState['result']>, saved: boolean) {
  const race = RACES[raceIndex];
  const [title, note] = result.kind === 'busted' ? ['Bị bắt rồi!', 'Giấy tờ đâu, cho xem nào.']
    : result.kind === 'wrecked' ? ['Xe nát rồi!', 'Dắt bộ về tiệm sửa xe thôi.']
      : result.place === 1 ? ['Về nhất!', 'Cả phố ra đứng xem.']
        : result.place <= 3 ? [`Hạng ${result.place}!`, 'Đủ để khoe với xóm.'] : [`Hạng ${result.place}`, 'Phải vào top 3 mới có thưởng hạng.'];
  const money = o.change > 0 ? `<p class="gain">+${vnd(o.change)}</p>` : o.change < 0 ? `<p class="loss">−${vnd(-o.change)} ${result.kind === 'busted' ? 'tiền phạt' : 'tiền sửa xe'}</p>` : '';
  const bonus = o.bonus > 0 ? `<p>Trong đó thưởng chơi táo bạo <b>${vnd(o.bonus)}</b></p>` : '';
  const next = result.kind === 'finish' && result.place <= 3 && raceIndex + 1 < RACES.length;
  return `<div class="panel"><small>${race.name}</small><h2>${title}</h2><p>${note}</p>${money}${bonus}${wallet(o.save)}
    ${o.unlockedNew ? `<p>Đã mở chặng <b>${RACES[raceIndex + 1].name}</b></p>` : ''}
    ${saved ? '' : '<p class="loss">Trình duyệt không cho lưu, tiến trình sẽ mất khi đóng trang.</p>'}
    <div class="acts">${next ? `<button class="primary" data-act="race:${raceIndex + 1}">Chặng tiếp theo</button>` : ''}
    <button class="${next ? '' : 'primary'}" data-act="retry">Chạy lại</button><button data-act="shop">Tiệm xe</button><button data-act="home">Về nhà</button></div></div>`;
}
