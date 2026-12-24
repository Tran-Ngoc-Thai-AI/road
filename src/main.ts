import '../style.css';
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BIKES, DT, RACES, WEAPONS } from './data';
import { pauseAudio, RaceSound, resumeAudio, setMuted, unlockAudio } from './audio';
import { buzzOf, Clock, freezeOf } from './feel';
import { type Hints, hintsFor } from './hints';
import { bindKeyboard, controls } from './input';
import { loadAssets } from './render/assets';
import { bikePhotos } from './render/photo';
import { RaceView } from './render/view';
import { buyBike, loadSave, type Save, settle, storeSave } from './save';
import { autopilot } from './sim/ai';
import { crash, createRace, type Input, type RaceState, stepRace } from './sim/race';
import { hideScreen, homeHtml, Hud, loadErrorHtml, loadingHtml, pauseHtml, resultHtml, shopHtml, showScreen } from './ui';

const touch = matchMedia('(pointer: coarse)');
const portrait = matchMedia('(pointer: coarse) and (orientation: portrait)');

/** người dùng bật giảm chuyển động: không khựng hình, không rung, không vệt tốc độ */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let save = loadSave();
/** Đổi mức đồ họa thì tải lại trang, vì bộ đệm HDR chỉ chọn được lúc tạo renderer. */
const high = save.quality ? save.quality === 'high' : !touch.matches;
const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector<HTMLCanvasElement>('#game')!, antialias: true, outputBufferType: high ? THREE.HalfFloatType : THREE.UnsignedByteType,
});
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = high;
if (high) renderer.setEffects([new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.5, 1.6)]);
setMuted(save.muted);
let mode: 'menu' | 'race' | 'paused' | 'over' = 'menu';
let raceIndex = 0;
let st: RaceState;
let view: RaceView | undefined;
let hud: Hud | undefined;
let sound: RaceSound | undefined;
let hints: Hints | undefined;
/** thời gian đã trôi từ lúc chặng kết thúc, để xem nốt cảnh trước khi hiện bảng kết quả */
let after = 0;
const clock = new Clock();

/** Máy chạy dưới khoảng 45 fps thì giảm độ phân giải dần, thấp nhất còn một nửa. */
let quality = 1, slowFrames = 0, frames = 0;
function watchSpeed(dt: number) {
  frames++;
  if (dt > 0.022) slowFrames++;
  if (frames < 90) return;
  if (slowFrames > 60 && quality > 0.5) { quality -= 0.25; resize(); }
  frames = slowFrames = 0;
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, high ? 2 : 1.5) * quality);
  renderer.setSize(innerWidth, innerHeight);
  if (view) view.camera.aspect = innerWidth / innerHeight;
}
addEventListener('resize', resize);

function load(index: number, seed: number) {
  view?.dispose();
  hud?.remove();
  sound?.stop();
  hud = undefined;
  sound = undefined;
  st = createRace(RACES[index], BIKES.find((b) => b.id === save.bike)!, seed);
  view = new RaceView(st, renderer, high, calm);
  after = 0;
  clock.reset();
  resize();
  Object.assign(dev, { st });
}

function startRace(index: number) {
  raceIndex = index;
  hideScreen();
  load(index, Math.floor(Math.random() * 1e9));
  hud = new Hud(st, pause);
  hints = hintsFor(save.best, touch.matches);
  unlockAudio();
  sound = new RaceSound(st);
  controls.clear();
  controls.autoGas = touch.matches;
  mode = 'race';
}

function commit(next: Save) { save = next; return storeSave(save); }

/** Phía sau menu là một ván chạy tự động. */
function demo() {
  if (mode !== 'menu') { mode = 'menu'; load(0, 7); st.time = 0; st.cops = []; }
}

let photos: Record<string, string> | undefined;
/** Ảnh các xe, chụp một lần khi mở tiệm lần đầu. */
function shopPhotos() {
  if (!photos) { photos = bikePhotos(renderer, view!.scene.environment); resize(); }
  return photos;
}

const actions: Record<string, (arg: string) => void> = {
  home: () => { demo(); showScreen('home', homeHtml(save, high), actions); },
  shop: () => { demo(); showScreen('shop', shopHtml(save, shopPhotos()), actions); },
  race: (i) => startRace(Number(i)),
  retry: () => startRace(raceIndex),
  resume: () => { hideScreen(); controls.clear(); resumeAudio(); mode = 'race'; },
  reload: () => location.reload(),
  mute: () => { commit({ ...save, muted: !save.muted }); setMuted(save.muted); actions.home(''); },
  quality: (q) => {
    // trình duyệt chặn lưu thì tải lại trang cũng vô ích
    if (commit({ ...save, quality: q as Save['quality'] })) location.reload();
  },
  ride: (id) => { commit({ ...save, bike: id }); actions.shop(''); },
  buy: (id) => { const next = buyBike(save, id); if (next) commit(next); actions.shop(''); },
};

function pause() {
  if (mode !== 'race' || st.result) return;
  mode = 'paused';
  pauseAudio();
  showScreen('pause', pauseHtml(), actions);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('blur', pause);
portrait.addEventListener('change', () => { if (portrait.matches) pause(); });
bindKeyboard();
addEventListener('keydown', (e) => {
  if (e.code !== 'Escape' || e.repeat) return;
  if (mode === 'paused') actions.resume(''); else pause();
});

function playerInput(): Input {
  if (mode === 'race' && !st.result && !dev.bot) return controls.read();
  // menu, hoặc đã xong chặng: xe tự chạy
  return { ...autopilot(st, st.player, 2, st.result && mode !== 'menu' ? 12 : 99), punch: !st.result };
}

function step() {
  const count = Math.ceil(-st.time);
  stepRace(st, playerInput());
  if (mode === 'menu') {
    if (st.result) { mode = 'over'; demo(); }
    return;
  }
  if (st.time < 0 && Math.ceil(-st.time) !== count) sound!.countdown();
  for (const e of st.events) {
    sound!.event(e);
    view!.event(e);
    if (!calm) clock.freeze(freezeOf(e, st.player));
    // trình duyệt chỉ cho rung sau khi người dùng đã chạm; iPhone không có vibrate
    const buzz = touch.matches && navigator.userActivation?.hasBeenActive ? buzzOf(e, st.player) : 0;
    if (buzz) navigator.vibrate?.(buzz);
    if (e.type === 'go') hud!.toast('Chạy!');
    else if (e.type === 'siren') hud!.toast('Cảnh sát!');
    else if (e.type === 'escaped') hud!.toast('Cắt đuôi!');
    else if (e.type === 'near') hud!.praise('Lách sát!', e.money!);
    else if (e.type === 'down') hud!.praise(`Hạ ${e.rider.name}!`, e.money!);
    else if (e.type === 'steal') hud!.praise(`Giật được ${WEAPONS[e.weapon!].name.toLowerCase()}!`);
    else if (e.type === 'break' && e.rider === st.player) hud!.praise(`${WEAPONS[e.weapon!].name} gãy rồi!`);
  }
  const hint = hints?.next(st);
  if (hint) hud!.hint(hint);
  if (!st.result || mode !== 'race') return;
  if (after === 0 && st.result.kind === 'finish') sound!.finish(st.result.place <= 3);
  if (after === 0) hud!.toast(st.result.kind === 'finish' ? `Hạng ${st.result.place}!` : st.result.kind === 'busted' ? 'Bị bắt!' : 'Xe nát!', 3);
  after += DT;
  if (after < 2) return;
  mode = 'over';
  sound!.stop();
  const o = settle(save, raceIndex, st.result, st.bonus), stored = commit(o.save);
  showScreen('result', resultHtml(o, raceIndex, st.result, stored), actions);
}

/** Dựng một thời điểm cố định của chặng rồi đứng hình, để chụp ảnh so sánh. */
function shot(index: number, seconds: number, fall = 0, seed = 11) {
  hideScreen();
  load(index, seed);
  for (let left = Math.round(seconds / DT); left > 0 && !st.result; left--) {
    stepRace(st, { ...autopilot(st, st.player, 2, 99), punch: true });
    if (fall && left === Math.round(fall / DT)) crash(st, st.player);
    if (left < 60) view!.update(1);
  }
  mode = 'paused';
  return { s: Math.round(st.player.s), down: st.player.down, result: st.result };
}

const dev = { st: undefined as RaceState | undefined, renderer, bot: false, speed: 1, shot, controls };
if (import.meta.env.DEV) Object.assign(window, { __game: dev });

let last = 0, alpha = 0;
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  watchSpeed(dt);
  if (mode !== 'paused') alpha = clock.advance(dt * dev.speed, step);
  view!.update(alpha);
  renderer.render(view!.scene, view!.camera);
  hud?.update(st);
  if (mode !== 'paused') sound?.update();
}

showScreen('loading', loadingHtml(), actions);
loadAssets().then(() => {
  mode = 'over';
  actions.home('');
  renderer.setAnimationLoop(frame);
}, (e) => {
  console.error(e);
  showScreen('loading', loadErrorHtml(), actions);
});
