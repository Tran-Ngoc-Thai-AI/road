// Chụp 6 vị trí cố định và đo hiệu năng bằng một Chrome riêng. Cần `npm run dev -- --port 5199` đang chạy.
// Dùng: node tools/shoot.mjs <thư mục ra> [high|low] [--phone] [--only=0,3] [--noperf]
// --parts: liệt kê các lưới nhiều tam giác nhất trong từng cảnh.
// --live: thay vì chụp, để máy tự lái mỗi chặng 12 giây và đo fps (--only=1 để đo riêng một chặng). --switch: đổi chặng 10 lần xem bộ nhớ GPU có phình không.
// --play=<chặng> [--stop]: máy tự lái trọn chặng ở tốc độ nhanh tới bảng kết quả, chụp lúc ngã, lúc cảnh sát đuổi và lúc xong. --stop: dừng xe khi cảnh sát bám theo để bị bắt (dẹp hết xe cộ, kẻo bị tông nát xe trước).
// --touch (kèm --phone): lái bằng cử chỉ hai ngón trên lượt đầu của người mới.
// --curb: rê xe dọc sát tường hai bên vỉa hè cả 3 chặng, đo phần màn hình bị vật cách máy quay dưới 3 m che, chụp chỗ tệ nhất.
// --calm: giả lập máy bật giảm chuyển động.
// --fight: dựng tay cảnh đánh nhau (đối thủ giơ vũ khí, đang cầm, đánh trúng) rồi chụp.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2), flags = args.filter((a) => a.startsWith('--')), [out, quality = 'high'] = args.filter((a) => !a.startsWith('--'));
const phone = flags.includes('--phone'), only = flags.find((f) => f.startsWith('--only='))?.slice(7).split(',').map(Number);
const SHOTS = [[0, 14, 'sang-1'], [0, 45, 'sang-2'], [1, 20, 'mua-1'], [1, 44, 'mua-2'], [2, 12, 'dem-1'], [2, 40, 'dem-2'], [0, 45, 'nga', 0.35], [0, 53, 'cong-vien'], [2, 56, 'cong-vien-dem'], [0, 95, 'cao-oc']];

const profile = mkdtempSync(join(tmpdir(), 'road-shoot-')), port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let closing = false;
const finish = (code, why) => {
  if (closing) return;
  closing = true;
  if (why) console.error(why);
  spawnSync('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000); // Windows nhả khóa file chậm
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.error(`chưa xóa được ${profile}: ${e.message}`); }
  process.exit(code);
};
setTimeout(() => finish(1, 'quá 75 giây, dừng'), 75_000);
chrome.on('exit', (code) => finish(1, `Chrome thoát sớm, mã ${code}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let tab;
  for (let i = 0; i < 50 && !tab; i++) {
    await sleep(200);
    tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
  }
  if (!tab) throw new Error('không nối được Chrome');
  const ws = new WebSocket(tab.webSocketDebuggerUrl), waiting = new Map(), log = [], remote = new Set();
  let id = 0;
  await new Promise((r) => { ws.onopen = r; });
  ws.onclose = () => finish(1, 'mất kết nối với Chrome');
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data), p = m.params;
    if (m.id) { waiting.get(m.id)(m); waiting.delete(m.id); }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) log.push(`${p.type}: ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (m.method === 'Runtime.exceptionThrown') log.push(`exception: ${p.exceptionDetails.exception?.description}`);
    if (m.method === 'Network.requestWillBeSent' && !/^(http:\/\/localhost|data:|blob:)/.test(p.request.url)) remote.add(p.request.url);
    if (m.method === 'Network.responseReceived' && p.response.status >= 400) log.push(`http ${p.response.status}: ${p.response.url}`);
  };
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', phone ? { width: 844, height: 390, deviceScaleFactor: 3, mobile: true } : { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  if (flags.includes('--calm')) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (phone) { await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('quai-xe-sai-gon', JSON.stringify({ unlocked: 3, muted: true, quality: '${quality}' }))` });
  await send('Page.navigate', { url: 'http://localhost:5199/' });
  for (let i = 0; !(await run('!!window.__game?.st')); i++) { if (i > 40) throw new Error(`game không tải xong: ${log.join('; ')}`); await sleep(200); }
  mkdirSync(out, { recursive: true });
  if (flags.includes('--switch')) {
    const memory = [];
    for (let i = 0; i < 10; i++) {
      await run(`__game.shot(${i % 3}, 1)`);
      await sleep(400);
      memory.push(await run('({ ...__game.renderer.info.memory, programs: __game.renderer.info.programs.length })'));
    }
    const report = JSON.stringify({ quality, phone, memory, console: log, remote: [...remote] }, null, 1);
    writeFileSync(join(out, `switch-${quality}${phone ? '-phone' : ''}.json`), report);
    console.log(report);
    finish(0);
  }
  if (flags.includes('--live')) {
    const live = [];
    for (const i of only ?? [0, 1, 2]) {
      const t0 = Date.now();
      await send('Page.reload'); await sleep(500);
      for (let k = 0; !(await run('!!window.__game?.st')); k++) { if (k > 40) throw new Error('game không tải lại được'); await sleep(200); }
      const loadMs = Date.now() - t0;
      await run(`__game.bot = true; document.querySelector('[data-act="race:${i}"]').click()`);
      await sleep(3500);
      live.push({ loadMs, ...await run(`new Promise((done) => {
        const gaps = []; let last = 0, t0 = 0;
        const tick = (t) => {
          if (last) gaps.push(t - last); else t0 = t;
          last = t;
          if (t - t0 < 12000) return requestAnimationFrame(tick);
          gaps.sort((a, b) => a - b);
          done({ race: ${i}, s: Math.round(__game.st.player.s), v: Math.round(__game.st.player.v * 3.6), fps: Math.round(gaps.length / 12), p99ms: +gaps[Math.floor(gaps.length * 0.99)].toFixed(1), pixelRatio: __game.renderer.getPixelRatio() });
        };
        requestAnimationFrame(tick);
      })`) });
      const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      writeFileSync(join(out, `live-${i}${phone ? '-phone' : ''}.jpg`), Buffer.from(result.data, 'base64'));
    }
    const report = JSON.stringify({ quality, phone, live, console: log, remote: [...remote] }, null, 1);
    writeFileSync(join(out, `live-${quality}${phone ? '-phone' : ''}${only ? `-${only}` : ''}.json`), report);
    console.log(report);
    finish(0);
  }
  if (flags.includes('--curb')) {
    const curb = [];
    await send('Emulation.setCPUThrottlingRate', { rate: 1 }); // đo hình học, không đo tốc độ
    for (const race of only ?? [0, 1, 2]) for (const side of [-1, 1]) {
      const row = await run(`(async () => {
        const { Raycaster, Vector2, Vector3 } = await import('/node_modules/.vite/deps/three.js'), g = __game, r = g.renderer, ratio = r.getPixelRatio(), ray = new Raycaster(), frame = () => new Promise(requestAnimationFrame);
        g.shot(${race}, 1); g.speed = 0;
        const st = g.st, p = st.player; st.rivals.forEach((x) => { x.s = x.ps = 1e5; }); st.vehicles = []; r.setPixelRatio(0.3);
        let scene, camera; const own = r.render; r.render = function (s, c) { if (c.isPerspectiveCamera) { scene = s; camera = c; } return own.call(r, s, c); };
        const put = (s) => { p.s = p.ps = s; p.x = p.px = ${side} * (st.track.halfWidth + 3.1); p.v = 15; p.down = 0; p.vx = 0; };
        for (let i = 0; i < 60; i++) { put(120); await frame(); }
        const cover = [], ndc = new Vector2(), head = new Vector3(); let hidden = 0;
        for (let s = 120; s < st.track.finish; s += 17) {
          put(s); await frame(); await frame();
          camera.updateMatrixWorld();
          const solid = []; scene.traverse((o) => { if (o.isMesh && o.visible && o.material.colorWrite !== false && !o.material.transparent && !(o.isInstancedMesh && !o.count)) { if (o.isInstancedMesh) o.boundingSphere = null; solid.push(o); } });
          let n = 0; ray.near = 0; ray.far = 3;
          for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { ray.setFromCamera(ndc.set(-0.9 + i * 0.3, -0.8 + j * 0.4), camera); if (ray.intersectObjects(solid, false).length) n++; }
          cover.push([Math.round((n / 35) * 100), s]);
          const w = st.track.world(s, p.x); head.set(w.x, w.y + 1.3, w.z); const d = head.distanceTo(camera.position);
          ray.set(camera.position, head.sub(camera.position).normalize()); ray.far = d - 1.2; if (ray.intersectObjects(solid, false).length) hidden++;
        }
        const worst = cover.reduce((a, b) => (b[0] > a[0] ? b : a));
        r.setPixelRatio(ratio);
        for (let i = 0; i < 60; i++) { put(worst[1]); await frame(); }
        r.render = own;
        return { race: ${race}, side: ${side}, spots: cover.length, over25: cover.filter(([c]) => c >= 25).length, worstPercent: worst[0], worstAt: worst[1], bikeHidden: hidden };
      })()`);
      const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      writeFileSync(join(out, `via-he-${race}${side > 0 ? '-phai' : '-trai'}.jpg`), Buffer.from(result.data, 'base64'));
      curb.push(row); console.log(JSON.stringify(row));
    }
    writeFileSync(join(out, `via-he${only ? `-${only}` : ''}.json`), JSON.stringify({ curb, console: log, remote: [...remote] }, null, 1));
    console.log(log.join('; '));
    finish(0);
  }
  if (flags.includes('--touch')) {
    // lượt đầu của người mới, lái bằng hai ngón tay thật (cần --phone)
    await run(`localStorage.clear()`);
    await run(`document.querySelector('[data-act="race:0"]').click()`);
    const finger = (type, ...pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
    const read = () => run(`(() => { const i = __game.controls.read(); return { steer: +i.steer.toFixed(2), gas: i.gas, brake: i.brake, punch: i.punch, boost: !!i.boost }; })()`);
    const at = async (name) => { const r = await run(`(() => { const b = document.querySelector('[data-touch="${name}"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`); return r; };
    const snap = async (name) => writeFileSync(join(out, `${name}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64'));
    const steps = {}, note = async (name) => { await sleep(120); steps[name] = await read(); };
    const [punch, boost, brake] = [await at('punch'), await at('boost'), await at('brake')];
    await finger('touchStart', [1, 170, 280]); await note('cham');
    await finger('touchMove', [1, 192, 280]); await note('keo phai 22');
    await finger('touchMove', [1, 300, 285]); await note('keo phai 130');
    await finger('touchMove', [1, 262, 285]); await note('keo nguoc lai 38');
    await finger('touchMove', [1, 160, 285]); await note('keo han sang trai');
    await finger('touchStart', [1, 160, 285], [2, ...punch]); await note('them ngon Dam');
    await finger('touchMove', [1, 160, 285], [2, ...boost]); await note('ngon 2 truot sang Vot');
    await finger('touchMove', [1, 270, 285], [2, ...boost]); await sleep(900); await finger('touchMove', [1, 215, 285], [2, ...boost]); await sleep(1200); await snap('cham-hai-ngon');
    await finger('touchEnd', [2, ...boost]); await note('nhac ngon lai');
    await finger('touchEnd'); await note('nhac het');
    await finger('touchStart', [3, ...brake]); await note('Thang'); await finger('touchEnd');
    // đấm thật một đối thủ kề bên, xem máy có được lệnh rung không
    await run(`window.__buzz = []; const v = navigator.vibrate.bind(navigator); navigator.vibrate = (ms) => (__buzz.push([ms, v(ms)]), true)`);
    await run(`{ const { player: p, rivals: [r] } = __game.st; Object.assign(r, { s: p.s + 0.3, x: p.x + 1.3, v: p.v, weapon: undefined, windup: 0 }); }`);
    await finger('touchStart', [4, ...punch]); await sleep(500); await finger('touchEnd');
    const buzz = await run('__buzz');
    const boxes = await run(`[...document.querySelectorAll('.pad button, .stick, .bars, .place, .speed, .pause-btn, .route')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 6) || e.className, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; })`);
    const overlap = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]).map((b) => `${a[0]}/${b[0]}`));
    await sleep(400); const hint = await run(`document.querySelector('.hint').innerText`); await snap('goi-y');
    const report = JSON.stringify({ steps, boxes, overlap, buzz, hint, console: log, remote: [...remote] }, null, 1);
    writeFileSync(join(out, 'cham.json'), report); console.log(report.replace(/\s+/g, ' '));
    finish(0);
  }
  if (flags.includes('--fight')) {
    await run(`document.querySelector('[data-act="race:${only?.[0] ?? 0}"]').click(); __game.speed = 0`);
    // foe: đối thủ hung hăng nhất, đứng cách người chơi 1,4 m; thời gian đứng yên nên cảnh giữ nguyên để chụp
    const scene = async (name, code) => {
      await run(`(() => { const st = __game.st, p = st.player, foe = st.rivals.find((r) => r.name === 'Hai Cà Khịa'), at = (r, s, x) => Object.assign(r, { s, ps: s, x, px: x, v: 25, down: 0, attack: null, windup: 0, stamina: 60 });
        st.time = 20; st.vehicles = []; st.hazards = []; at(p, 460, 2); p.weapon = null; ${code} })()`);
      await sleep(900);
      writeFileSync(join(out, `${name}${phone ? '-phone' : ''}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64'));
    };
    for (const type of ['dep', 'choi', 'chao']) await scene(`vung-${type}`, `at(foe, 461.2, 3.4); foe.weapon = { type: '${type}', uses: 4 }; foe.windup = 0.1;`);
    await scene('cam-chao', `at(foe, 462, 0.4); p.weapon = { type: 'chao', uses: 4 };`);
    await scene('danh-choi-trai', `at(foe, 461.2, 0.2); foe.weapon = null; p.weapon = { type: 'choi', uses: 5 }; p.attack = { type: 'punch', side: -1, t: 0.17 };`);
    await scene('lach-sat', `at(foe, 470, 5); p.boost = 0.75; p.weapon = { type: 'dep', uses: 7 }; st.vehicles = [{ type: 'bus', s: 462, ps: 462, x: 4.1, px: 4.1, v: 10, cruise: 10, lane: 4.1, tint: 0.3 }];`);
    // đánh thật bằng phím J, dừng thời gian ngay sau cú trúng để chụp tia lửa; stall là thời gian ván chơi đứng yên sau cú trúng
    const stall = {};
    for (const type of ['', 'dep', 'choi', 'chao']) {
      await scene('tam', `at(foe, 460.8, 3.4); foe.weapon = null; foe.aggression = 0; st.rivals.forEach((r) => { if (r !== foe) r.s = r.ps = 100; }); p.weapon = ${type ? `{ type: '${type}', uses: 3 }` : 'null'}; p.cooldown = 0;`);
      stall[type || 'tay'] = await run(`new Promise((done) => {
        const st = __game.st, foe = st.rivals.find((r) => r.name === 'Hai Cà Khịa'), full = foe.stamina; let hitAt = 0, frozen = 0, seen = 0;
        __game.speed = 1; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }));
        const tick = (t) => {
          if (!hitAt && foe.stamina < full - 5) { hitAt = t; seen = st.time; dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyJ' })); }
          else if (hitAt && st.time > seen + 0.001 && !frozen) frozen = Math.round(t - hitAt);
          if (hitAt && st.time > seen + 0.07) { __game.speed = 0; return done(frozen); }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      })`);
      await sleep(120);
      writeFileSync(join(out, `trung-${type || 'tay'}${phone ? '-phone' : ''}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64'));
    }
    // bấm phím thật: Vọt trên đường trống, rồi về đích để xem bảng kết quả có thưởng
    await run(`(() => { const p = __game.st.player; __game.st.vehicles = []; __game.st.rivals.forEach((r) => { r.s = r.ps = 100; }); p.v = 20; p.boost = 1; p.weapon = null; __game.speed = 1; for (const code of ['KeyW', 'KeyL']) dispatchEvent(new KeyboardEvent('keydown', { code })); })()`);
    await sleep(2500);
    const boosted = await run(`({ kmh: Math.round(__game.st.player.v * 3.6), top: Math.round(__game.st.player.bike.vmax * 3.6), boost: +__game.st.player.boost.toFixed(2) })`);
    writeFileSync(join(out, `vot${phone ? '-phone' : ''}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64'));
    await run(`(() => { const st = __game.st, p = st.player; st.vehicles = []; st.cops = []; st.bonus = 240000; p.s = p.ps = st.track.finish - 20; })()`);
    await sleep(4500);
    writeFileSync(join(out, `ket-qua${phone ? '-phone' : ''}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64'));
    console.log(JSON.stringify({ stall, rush: await run(`getComputedStyle(document.querySelector('.rush')).display`), boosted, result: await run(`document.querySelector('.screen.result')?.innerText`), save: await run(`localStorage.getItem('quai-xe-sai-gon')`), console: log, remote: [...remote] }));
    finish(0);
  }
  const play = flags.find((f) => f.startsWith('--play='))?.slice(7);
  if (play) {
    const stop = flags.includes('--stop'), tag = `${play}-${quality}${phone ? '-phone' : ''}${stop ? '-stop' : ''}`, seen = {};
    const snap = async (name) => writeFileSync(join(out, `play-${tag}-${name}.jpg`), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).result.data, 'base64'));
    await run(`document.querySelector('[data-act="race:${play}"]').click(); __game.bot = true; __game.speed = 9;`);
    let now;
    for (;;) {
      now = await run(`(() => { const st = __game.st, p = st.player; return { s: Math.round(p.s), time: Math.round(st.time), police: st.cops.some((c) => c.phase === 'chase'), down: p.down > 0, chase: st.cops.some((c) => c.phase === 'chase' && Math.abs(c.rider.s - p.s) < 12), result: st.result, panel: document.querySelector('.screen.result')?.innerText }; })()`);
      for (const k of ['down', 'chase']) if (now[k] && !seen[k]) { seen[k] = now.s; await run('__game.speed = 0'); await sleep(100); await snap(k); await run('__game.speed = 9'); }
      if (stop && now.police && !seen.stop) { seen.stop = now.s; await run(`setInterval(() => { __game.st.vehicles = []; }, 50); __game.bot = false; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' }))`); }
      if (now.panel) break;
      await sleep(60);
    }
    await sleep(300); await snap('result');
    const report = JSON.stringify({ race: +play, quality, phone, stop, firstSeenAt: seen, ...now, save: JSON.parse(await run(`localStorage.getItem('quai-xe-sai-gon')`)), console: log, remote: [...remote] }, null, 1);
    writeFileSync(join(out, `play-${tag}.json`), report);
    console.log(report.replace(/\s+/g, ' '));
    finish(0);
  }
  const perf = {};
  for (const [i, [race, seconds, name, fall = 0]] of SHOTS.entries()) {
    if (only ? !only.includes(i) : i > 5) continue;
    const at = await run(`__game.shot(${race}, ${seconds}, ${fall})`);
    await sleep(800);
    const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    writeFileSync(join(out, `${name}${phone ? '-phone' : quality === 'low' ? '-low' : ''}.jpg`), Buffer.from(result.data, 'base64'));
    if (flags.includes('--parts')) console.log(name, await run(`new Promise((done) => {
      const r = __game.renderer, draw = r.render, sum = {}; let scene;
      r.render = function (s, c) { if (s.children.length > 3) scene = s; return draw.call(this, s, c); };
      setTimeout(() => {
        r.render = draw;
        scene.traverseVisible((m) => {
          if (!m.isMesh || !m.material.visible) return;
          const n = (m.geometry.index ?? m.geometry.attributes.position).count / 3, k = m.isInstancedMesh ? m.count : 1, key = (m.isInstancedMesh ? 'bản sao ' : 'lưới ') + n;
          if (k) sum[key] = [(sum[key]?.[0] ?? 0) + k, (sum[key]?.[1] ?? 0) + n * k];
        });
        done(Object.entries(sum).sort((a, b) => b[1][1] - a[1][1]).slice(0, 24).map(([k, [c, t]]) => k + ' x' + c + ' = ' + Math.round(t / 1000) + 'k').join('; '));
      }, 500);
    })`));
    if (flags.includes('--noperf')) continue;
    // tắt autoReset để cộng cả lượt vẽ bóng đổ và hậu kỳ
    perf[name] = { ...at, ...(await run(`new Promise((done) => {
      const info = __game.renderer.info, gaps = []; let n = 0, t0 = 0, last = 0, calls = 0, tris = 0;
      info.autoReset = false; info.reset();
      const tick = (t) => {
        if (n++) { gaps.push(t - last); calls = Math.max(calls, info.render.calls); tris = Math.max(tris, info.render.triangles); } else t0 = t;
        last = t; info.reset();
        if (t - t0 < 2000) return requestAnimationFrame(tick);
        info.autoReset = true; gaps.sort((a, b) => a - b);
        done({ fps: Math.round((n - 1) / (t - t0) * 1000), p95ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), calls, tris, pixelRatio: __game.renderer.getPixelRatio() });
      };
      requestAnimationFrame(tick);
    })`)) };
  }
  const gpu = await run(`(() => { const g = __game.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })()`);
  const report = JSON.stringify({ quality, phone, gpu, perf, console: log, remote: [...remote] }, null, 1);
  if (!flags.includes('--noperf')) writeFileSync(join(out, `perf-${quality}${phone ? '-phone' : ''}.json`), report);
  console.log(report);
  finish(0);
} catch (e) { finish(1, e); }
