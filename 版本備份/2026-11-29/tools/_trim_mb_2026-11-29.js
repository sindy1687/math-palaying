/* 把 assets/mb/ 裡主體偏小的 PNG 依不透明內容裁緊（保留原檔加 _raw 備份）。
   執行：node _srv.js 開著 → node tools/_trim_mb.js */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '..');
const FILES = ['mb_letter', 'mb_popper', 'mb_cottage2', 'mb_gbanner'];
const PAGE_JS = `
async function trimOne(url, pad) {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const D = g.getImageData(0, 0, cv.width, cv.height), P = D.data;
  let x0 = cv.width, x1 = 0, y0 = cv.height, y1 = 0;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (P[(y * cv.width + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2;
  const o = document.createElement('canvas'); o.width = w; o.height = h;
  o.getContext('2d').drawImage(cv, x0, y0, x1 - x0 + 1, y1 - y0 + 1, pad, pad, x1 - x0 + 1, y1 - y0 + 1);
  return o.toDataURL('image/png');
}`;

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9375', '--user-data-dir=' + path.join(__dirname, 'results', '_trim' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9375/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.text)); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  await ev(PAGE_JS + '\n1');
  for (const f of FILES) {
    const file = path.join(ROOT, 'assets', 'mb', f + '.png');
    fs.copyFileSync(file, path.join(ROOT, 'tools', 'results', '_src', f + '_raw.png'));
    const u = await ev(`trimOne('http://localhost:8765/assets/mb/${f}.png', 6)`);
    fs.writeFileSync(file, Buffer.from(u.split(',')[1], 'base64'));
    const b = fs.readFileSync(file);
    console.log(f, '→', b.readUInt32BE(16) + 'x' + b.readUInt32BE(20));
  }
  ws.close(); p.kill(); process.exit(0);
})();
