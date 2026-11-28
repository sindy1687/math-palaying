/* 診斷：每欄 alpha>16 的像素數，找動物之間的低點切線。
   node tools/_colalpha.js <png> */
const { spawn } = require('child_process');
const path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9347;
const SRC = pathToFileURL(path.resolve(process.argv[2])).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  const out = await ev(`(async function(){
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas');
    c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, W, H).data, col = new Array(W).fill(0);
    for (let x = 0; x < W; x++) { let n = 0; for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 16) n++; col[x] = n; }
    /* 預期 5 隻：在每對相鄰動物的中間區域找最低欄 */
    const cuts = [0];
    for (let k = 1; k < 5; k++) {
      const lo = W * k / 5 - 60, hi = W * k / 5 + 60;
      let bi = lo | 0, bv = 1e9;
      for (let x = Math.max(1, lo | 0); x < Math.min(W - 1, hi | 0); x++) if (col[x] < bv) { bv = col[x]; bi = x; }
      cuts.push(bi + ':' + bv);
    }
    cuts.push(W - 1);
    return JSON.stringify({ W, H, cuts });
  })()`);
  console.log(out);
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
