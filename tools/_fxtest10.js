// 上限按鈕縮小驗證
const CDP = 'http://localhost:9223', URL = 'http://localhost:8765/index.html';
const { execFile } = require('child_process');
let id = 0; const pend = {};
async function mkws(t) { return new Promise((res, rej) => { const w = new WebSocket(t); w.onopen = () => res(w); w.onerror = rej; }); }
async function send(w, m, p) { return new Promise((res, rej) => { const i = ++id; pend[i] = { res, rej }; w.send(JSON.stringify({ id: i, method: m, params: p })); }); }
async function evaljs(w, expr) { const r = await send(w, 'Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function run() {
  execFile('powershell', ['-Command', 'Start-Process "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" -ArgumentList "--remote-debugging-port=9223","--headless=new","--window-size=1280,900","' + URL + '"'], () => { });
  await sleep(3500);
  const l = await (await fetch(CDP + '/json')).json();
  const page = l.find(t => t.type === 'page' && t.url.includes('index.html'));
  const w = await mkws(page.webSocketDebuggerUrl);
  w.onmessage = e => { const d = JSON.parse(e.data); if (d.id && pend[d.id]) { pend[d.id].res(d.result || d); delete pend[d.id]; } };
  await send(w, 'Runtime.enable', {});
  await send(w, 'Network.enable', {});
  await send(w, 'Network.setCacheDisabled', { cacheDisabled: true });
  await send(w, 'Page.enable', {});
  await send(w, 'Page.reload', { ignoreCache: true });
  await sleep(3000);
  for (let i = 0; i < 30; i++) { if (await evaljs(w, 'typeof ST!=="undefined"&&!!ST.avatar')) break; await sleep(400); }
  await evaljs(w, `ST.leaves=100;const f=fishSt();f.used=3;save();fishOpen()`);
  await sleep(600);
  console.log('OUT:', await evaljs(w, `[...document.querySelectorAll('#fpstats>*')].map(e=>e.className+':'+Math.round(e.getBoundingClientRect().left)+','+Math.round(e.getBoundingClientRect().top)+','+Math.round(e.getBoundingClientRect().width)).join(' ; ')`));
  const shot = await send(w, 'Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync('tools/results/fp-out-btn.png', Buffer.from(shot.data, 'base64'));
  console.log('done');
  process.exit(0);
}
run().catch(e => { console.log('ERR', e.message); process.exit(1); });
