/* mb_scroll.jpg 黑底去背 → mb_scroll.png */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ROOT = path.join(__dirname, '..');

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9377', '--user-data-dir=' + path.join(__dirname, 'results', '_debg' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9377/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.text)); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  const u = await ev(`(async () => {
    const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'http://localhost:8765/assets/mb/mb_scroll.jpg'; });
    const cw = img.naturalWidth, ch = img.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const D = g.getImageData(0, 0, cw, ch), P = D.data;
    const seedOk = i => Math.max(P[i], P[i + 1], P[i + 2]) < 42;
    const growOk = i => Math.max(P[i], P[i + 1], P[i + 2]) < 78;
    const seen = new Uint8Array(cw * ch), q = [];
    const push = (x, y, seed) => { const j = y * cw + x; if (!seen[j] && (seed ? seedOk(j * 4) : growOk(j * 4))) { seen[j] = 1; q.push(j); } };
    for (let x = 0; x < cw; x++) { push(x, 0, 1); push(x, ch - 1, 1); }
    for (let y = 0; y < ch; y++) { push(0, y, 1); push(cw - 1, y, 1); }
    while (q.length) { const j = q.pop(), x = j % cw, y = (j / cw) | 0;
      if (x > 0) push(x - 1, y); if (x < cw - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < ch - 1) push(x, y + 1); }
    for (let j = 0; j < cw * ch; j++) if (seen[j]) P[j * 4 + 3] = 0;
    g.putImageData(D, 0, 0);
    let x0 = cw, x1 = 0, y0 = ch, y1 = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (P[(y * cw + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = x1 - x0 + 1 + 12, h = y1 - y0 + 1 + 12;
    const o = document.createElement('canvas'); o.width = w; o.height = h;
    o.getContext('2d').drawImage(cv, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 6, 6, x1 - x0 + 1, y1 - y0 + 1);
    return o.toDataURL('image/png');
  })()`);
  fs.writeFileSync(path.join(ROOT, 'assets', 'mb', 'mb_scroll.png'), Buffer.from(u.split(',')[1], 'base64'));
  const b = fs.readFileSync(path.join(ROOT, 'assets', 'mb', 'mb_scroll.png'));
  console.log('mb_scroll.png →', b.readUInt32BE(16) + 'x' + b.readUInt32BE(20));
  ws.close(); p.kill(); process.exit(0);
})();
