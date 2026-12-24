import type { RaceEvent, RaceState } from './sim/race';

// Toàn bộ âm thanh tạo bằng Web Audio, không có file nào.

let ctx: AudioContext | undefined;
let master: GainNode;
let noise: AudioBuffer;
let muted = false;

/** Trình duyệt chỉ cho phát tiếng sau khi người dùng bấm, nên gọi hàm này trong lúc xử lý cú bấm. */
export function unlockAudio() {
  if (ctx) { void ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; } // máy không có thiết bị âm thanh thì chơi không tiếng
  const limiter = ctx.createDynamicsCompressor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.6;
  master.connect(limiter).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setMuted(on: boolean) { muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : 0.6, ctx.currentTime, 0.02); }
export function pauseAudio() { void ctx?.suspend(); }
export function resumeAudio() { void ctx?.resume(); }

function tone(type: OscillatorType, from: number, to: number, dur: number, vol: number, delay = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}
function burst(freq: number, dur: number, vol: number, type: BiquadFilterType = 'lowpass') {
  if (!ctx) return;
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  n.buffer = noise;
  f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.3, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(master);
  n.start(t, Math.random()); n.stop(t + dur);
}

/** Tiếng kéo dài suốt một chặng: máy xe, gió, mưa, còi hú. */
export class RaceSound {
  private stopAll: (() => void) | undefined;
  private engine?: { a: OscillatorNode; b: OscillatorNode; g: GainNode; f: BiquadFilterNode };
  private wind?: GainNode;
  private jet?: GainNode;
  private siren?: { o: OscillatorNode; g: GainNode };
  private nextHorn = 0;

  constructor(private st: RaceState) {
    if (!ctx) return;
    const c = ctx, nodes: (OscillatorNode | AudioBufferSourceNode)[] = [], out = c.createGain();
    out.connect(master);
    const osc = (type: OscillatorType, freq: number) => { const o = c.createOscillator(); o.type = type; o.frequency.value = freq; o.start(); nodes.push(o); return o; };
    const gain = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const hiss = (freq: number, vol: number) => {
      const n = c.createBufferSource(), f = c.createBiquadFilter(), g = gain(vol, out);
      n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.4;
      n.connect(f).connect(g); n.start(); nodes.push(n);
      return g;
    };
    const f = c.createBiquadFilter(), g = gain(0, out);
    f.type = 'lowpass'; f.connect(g);
    const a = osc('sawtooth', 60), b = osc('square', 30);
    a.connect(f); b.connect(f);
    this.engine = { a, b, g, f };
    this.wind = hiss(700, 0);
    this.jet = hiss(1700, 0);
    if (st.def.time === 'rain') hiss(3500, 0.09);
    const so = osc('triangle', 700), sg = gain(0, out);
    so.connect(sg);
    this.siren = { o: so, g: sg };
    this.stopAll = () => { nodes.forEach((n) => n.stop()); out.disconnect(); };
  }

  update() {
    if (!ctx || !this.engine) return;
    const { player: p, cops, vehicles, time } = this.st, t = ctx.currentTime, k = p.v / p.bike.vmax;
    // bốn số: trong mỗi số tiếng máy cao dần rồi tụt xuống
    const gear = Math.min(3, Math.floor(k * 4)), rev = p.down > 0 ? 0.1 : (p.boosting ? 0.6 : 0.35) + (k * 4 - gear) * 0.45 + gear * 0.06;
    const base = 45 + rev * 110;
    this.engine.a.frequency.setTargetAtTime(base, t, 0.04);
    this.engine.b.frequency.setTargetAtTime(base / 2, t, 0.04);
    this.engine.f.frequency.setTargetAtTime(300 + rev * 1500, t, 0.05);
    this.engine.g.gain.setTargetAtTime(p.down > 0 ? 0.03 : 0.1 + k * 0.05, t, 0.05);
    this.wind!.gain.setTargetAtTime(k * k * 0.14, t, 0.1);
    this.jet!.gain.setTargetAtTime(p.boosting ? 0.3 : 0, t, 0.06);

    const near = Math.min(...cops.filter((c) => c.phase === 'chase').map((c) => Math.abs(c.rider.s - p.s)), 999);
    this.siren!.g.gain.setTargetAtTime(near < 200 ? 0.14 / (1 + near / 25) : 0, t, 0.1);
    this.siren!.o.frequency.setTargetAtTime(time % 1 < 0.5 ? 620 : 880, t, 0.03);

    // xe cộ bóp còi khi người chơi lao tới gần
    if (t > this.nextHorn && p.down === 0 && p.v > 12) {
      const v = vehicles.find((o) => o.s > p.s && o.s - p.s < 28 && Math.abs(o.x - p.x) < 1.8);
      if (v) {
        this.nextHorn = t + 1.2;
        if (v.type === 'bus') { tone('sawtooth', 185, 184, 0.7, 0.16); tone('sawtooth', 233, 232, 0.7, 0.13); }
        else if (v.type === 'car') { tone('square', 392, 390, 0.35, 0.07); tone('square', 494, 492, 0.35, 0.06); }
        else for (const d of [0, 0.16]) tone('square', 640, 630, 0.11, 0.07, d); // tin tin
      }
    }
  }

  event(e: RaceEvent) {
    const mine = e.rider === this.st.player, near = Math.abs(e.rider.s - this.st.player.s) < 25;
    if (!mine && !near) return;
    const v = mine ? 1 : 0.5;
    switch (e.type) {
      case 'crash': burst(2600, 0.7, 0.7 * v); tone('triangle', 170, 40, 0.4, 0.5 * v); for (const d of [0.12, 0.27, 0.45]) tone('square', 900 - d * 900, 300, 0.07, 0.07 * v, d); break;
      case 'hit':
        if (e.weapon === 'chao') { // keng
          for (const [f, vol] of [[523, 0.3], [1187, 0.2], [2093, 0.12]]) tone('triangle', f, f * 0.985, 0.7, vol * v);
          tone('sine', 150, 50, 0.2, 0.6 * v);
        } else if (e.weapon === 'choi') { burst(2400, 0.2, 0.55 * v, 'bandpass'); tone('sine', 140, 50, 0.18, 0.55 * v); }
        else if (e.weapon === 'dep') { burst(5200, 0.07, 0.6 * v, 'highpass'); burst(1800, 0.1, 0.5 * v); tone('sine', 320, 110, 0.09, 0.45 * v); } // bép
        else { tone('sine', 190, 55, 0.16, 0.6 * v); burst(1400, 0.09, 0.4 * v); }
        break;
      case 'windup': tone('triangle', 330, 660, 0.3, 0.14 * v); break;
      case 'steal': tone('square', 660, 660, 0.07, 0.08); tone('square', 990, 990, 0.12, 0.08, 0.08); break;
      case 'break': burst(3200, 0.12, 0.4 * v); tone('square', 240, 90, 0.12, 0.12 * v); break;
      case 'near': burst(1500, 0.32, 0.4, 'bandpass'); break;
      case 'swing': burst(1900, 0.14, 0.14 * v, 'bandpass'); break;
      case 'brush': burst(4200, 0.08, 0.12 * v, 'highpass'); break;
      case 'pothole': tone('sine', 110, 45, 0.18, 0.5 * v); break;
      case 'go': tone('square', 880, 880, 0.5, 0.12); break;
      case 'escaped': [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.16, 0.2, i * 0.09)); break;
      case 'busted': [392, 330, 262].forEach((f, i) => tone('sawtooth', f, f * 0.97, 0.3, 0.12, i * 0.28)); break;
    }
  }

  finish(win: boolean) { (win ? [523, 659, 784, 1047, 784, 1047] : [440, 392, 349]).forEach((f, i) => tone('triangle', f, f, 0.22, 0.22, i * 0.13)); }
  countdown() { tone('square', 440, 440, 0.14, 0.1); }
  stop() { this.stopAll?.(); this.stopAll = undefined; }
}
