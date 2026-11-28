const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9351;
const SRC = pathToFileURL(path.resolve(process.argv[2])).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await sleep(800);
  console.log(await ev(`(async function(){
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas');
    c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    let lo = 255, hi = 0, opaque = 0, trans = 0;
    const colA = [], W2 = W;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a < lo) lo = a; if (a > hi) hi = a; if (a > 200) opaque++; if (a < 30) trans++; }
    // per-column opaque counts summary (20 buckets)
    const buckets = new Array(20).fill(0);
    for (let xx = 0; xx < W2; xx++) { let n = 0; for (let y = 0; y < H; y++) if (d[(y * W2 + xx) * 4 + 3] >= 150) n++; buckets[Math.floor(xx / W2 * 20)] += n; }
    // sample corner colors
    const px = (xx, y) => { const i = (y * W + xx) * 4; return [d[i], d[i+1], d[i+2], d[i+3]].join(','); };
    return JSON.stringify({ W, H, lo, hi, opaque, trans, corners: [px(2,2), px(W-3,2), px(2,H-3), px(W-3,H-3)], buckets });
  })()`));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
