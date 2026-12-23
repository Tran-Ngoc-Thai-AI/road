import '../style.css';
import * as THREE from 'three';
import { BIKES, DT, RACES } from './data';
import { readInput } from './input';
import { RaceView } from './render/view';
import { autopilot } from './sim/ai';
import { createRace, stepRace } from './sim/race';
import { Hud } from './ui';

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#game')!, antialias: true });
const st = createRace(RACES[Number(new URLSearchParams(location.search).get('r') ?? 0)], BIKES[0], 1);
const view = new RaceView(st);
const hud = new Hud(st);
const dev = { st, renderer, bot: false };

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  view.camera.aspect = innerWidth / innerHeight;
}
addEventListener('resize', resize);
resize();

function step() {
  stepRace(st, dev.bot ? { ...autopilot(st, st.player, 2, 99), punch: true } : readInput());
  for (const e of st.events) if (e.type === 'go') hud.toast('CHẠY!');
  for (const e of st.events) { if (e.type === 'siren') hud.toast('CẢNH SÁT!'); if (e.type === 'escaped') hud.toast('CẮT ĐUÔI!'); }
  if (st.result?.kind === 'busted') hud.toast('BỊ BẮT!');
  if (st.result?.kind === 'finish') hud.toast(`HẠNG ${st.result.place}`);
}

let last = 0, acc = 0;
renderer.setAnimationLoop((now) => {
  acc += Math.min((now - last) / 1000, 0.1);
  last = now;
  while (acc >= DT) { step(); acc -= DT; }
  view.update(acc / DT);
  renderer.render(view.scene, view.camera);
  hud.update(st);
});

if (import.meta.env.DEV) Object.assign(window, { __game: dev });
