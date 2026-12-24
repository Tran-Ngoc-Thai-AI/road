// Chạy bản dist/ thật (`npm run preview`) với một bản lưu của v1, bấm menu và lái bằng phím. Dùng: npm run build, rồi node tools/try-dist.mjs <thư mục ra>
import { spawn, spawnSync } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const out = process.argv[2], port = 9950, profile = mkdtempSync(join(tmpdir(), 'road-dist-')), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('cmd', ['/c', 'npx vite preview --port 4199 --strictPort'], { stdio: 'ignore' });
const ch = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--mute-audio', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
const end = () => { for (const p of [srv, ch]) spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); process.exit(); }; setTimeout(() => { console.log('quá 50 giây'); end(); }, 50000);
let tab; while (!tab) { await sleep(300); tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => 0); }
const ws = new WebSocket(tab.webSocketDebuggerUrl), w = new Map(), bad = [], urls = []; let id = 0; await new Promise((r) => { ws.onopen = r; });
ws.onmessage = ({ data }) => { const m = JSON.parse(data), p = m.params; w.get(m.id)?.(m.result); if (m.method === 'Runtime.exceptionThrown' || (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(p.type))) bad.push(JSON.stringify(p).slice(0, 300)); if (m.method === 'Network.requestWillBeSent') urls.push(p.request.url); if (m.method === 'Network.responseReceived' && p.response.status >= 400) bad.push(p.response.status + p.response.url); };
const send = (method, params = {}) => new Promise((r) => { w.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), run = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.value;
const key = (type, code) => send('Input.dispatchKeyEvent', { type, code, key: code }), snap = async (n) => writeFileSync(join(out, n), Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'));
for (const m of ['Runtime', 'Network', 'Page']) await send(m + '.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `if (!localStorage.getItem('quai-xe-sai-gon')) localStorage.setItem('quai-xe-sai-gon', '{"money":12500000,"bikes":["cub","so"],"bike":"so","unlocked":2,"best":{"cholon":1},"muted":true}')` });
while (!(await fetch('http://localhost:4199/').catch(() => 0))) await sleep(200);
await send('Page.navigate', { url: 'http://localhost:4199/' });
for (let i = 0; i < 60 && !(await run(`!!document.querySelector('.screen.home')`)); i++) await sleep(200);
const r = { home: (await run(`document.querySelector('.screen.home').innerText`)).replace(/\n+/g, ' / ') }; await sleep(1000); await snap('dist-menu.jpg');
await run(`document.querySelector('[data-act="shop"]').click()`); r.shop = (await run(`document.querySelector('.screen.shop').innerText`)).replace(/\n+/g, ' / '); await snap('dist-tiem-xe.jpg');
await run(`document.querySelector('[data-act="home"]').click()`); await run(`document.querySelector('[data-act="race:1"]').click()`); await sleep(4000);
await key('keyDown', 'KeyW'); await sleep(5000); await key('keyDown', 'KeyA'); await sleep(250); await key('keyUp', 'KeyA'); await key('keyDown', 'KeyJ'); await sleep(150); await snap('dist-dang-chay.jpg'); r.hud = (await run(`document.body.innerText`)).replace(/\n+/g, ' / ').slice(0, 200);
await key('keyDown', 'Escape'); await sleep(300); r.pause = await run(`document.querySelector('.screen.pause')?.innerText`); await run(`document.querySelector('[data-act="home"]').click()`);
r.saveAfter = await run(`localStorage.getItem('quai-xe-sai-gon')`); r.bad = bad; r.requests = urls.length; r.remote = urls.filter((u) => !/^(http:\/\/localhost:4199|data:|blob:)/.test(u));
writeFileSync(join(out, 'dist.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r)); end();
