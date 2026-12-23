import * as THREE from 'three';
import { BIKES, DT, RACES } from './data';
import { readInput } from './input';
import { RaceView } from './render/view';
import { createRace, stepRace } from './sim/race';

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#game')!, antialias: true });
const ui = document.querySelector<HTMLDivElement>('#ui')!;
const st = createRace(RACES[0], BIKES[0], 1);
const view = new RaceView(st);

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  view.camera.aspect = innerWidth / innerHeight;
}
addEventListener('resize', resize);
resize();

let last = 0, acc = 0;
renderer.setAnimationLoop((now) => {
  acc += Math.min((now - last) / 1000, 0.1);
  last = now;
  while (acc >= DT) { stepRace(st, readInput()); acc -= DT; }
  view.update(acc / DT);
  renderer.render(view.scene, view.camera);
  ui.textContent = `${Math.round(st.player.v * 3.6)} km/h, ${Math.round(st.player.s)} m xe ${Math.round(st.player.health)} ${st.result?.kind ?? ""}`;
});

if (import.meta.env.DEV) Object.assign(window, { __game: { st, renderer } });
