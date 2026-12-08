/* 單排動物切圖（處理有連續光暈的素材）：用 alpha>=150 找每隻的實心核心範圍，
   核心之間取中點切開，切口 30px 羽化讓光暈淡出，保留原始 RGBA。
   node tools/_slice_row.js <來源png> <名稱json陣列> [切口x座標json陣列]
   第三參數省略時自動用實心核心找切點；光暈太濃連不起來時可手動給 4 個切口。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9349;
const ROOT = path.resolve(__dirname, '..');
const [, , SRCP, NAMES_J, CUTS_J] = process.argv, NAMES = JSON.parse(NAMES_J), CUTS = CUTS_J ? JSON.parse(CUTS_J) : null;
const SRC = pathToFileURL(path.resolve(SRCP)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  const out = await ev(`(async function(){
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, c0 = document.createElement('canvas');
    c0.width = W; c0.height = H; const ctx = c0.getContext('2d'); ctx.drawImage(img, 0, 0);
    const idata = ctx.getImageData(0, 0, W, H), d = idata.data, N = ${NAMES.length};
    let cuts = ${CUTS ? JSON.stringify(CUTS) : 'null'};
    if (!cuts) {
      /* 每欄實心像素數（alpha>=150）→ 動物核心範圍 */
      const core = new Uint8Array(W);
      for (let x = 0; x < W; x++) { let n = 0; for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] >= 150) { n++; if (n >= 6) { core[x] = 1; break; } } }
      const ranges = []; let s = -1;
      for (let x = 0; x <= W; x++) { const on = x < W && core[x]; if (on && s < 0) s = x; if (!on && s >= 0) { ranges.push([s, x - 1]); s = -1; } }
      /* 距離太近的小段併進前一個核心（同隻動物內部細縫 <24px） */
      for (let i = ranges.length - 1; i > 0; i--) if (ranges[i][0] - ranges[i - 1][1] < 24) { ranges[i - 1][1] = ranges[i][1]; ranges.splice(i, 1); }
      if (ranges.length !== N) return JSON.stringify({ err: 'cores=' + ranges.length, ranges });
      cuts = [0]; for (let i = 1; i < N; i++) cuts.push((ranges[i - 1][1] + ranges[i][0]) / 2 | 0); cuts.push(W);
    } else cuts = [0, ...cuts, W];
    const rows = [];
    for (let t = 0; t < N; t++) {
      const x0 = cuts[t], x1 = cuts[t + 1], FE = 32;
      /* y 範圍：欄位中 alpha>10 */
      let y0 = H, y1 = -1;
      for (let x = x0; x < x1; x++) for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 10) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
      y0 = Math.max(0, y0 - 4); y1 = Math.min(H - 1, y1 + 4);
      const w = x1 - x0, h = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h;
      const sub = ctx.getImageData(x0, y0, w, h), sd = sub.data;
      for (let x = 0; x < w; x++) { const dl = Math.min(x, w - 1 - x); if (dl < FE) { const k = dl / FE; for (let y = 0; y < h; y++) sd[(y * w + x) * 4 + 3] *= k; } }
      c.getContext('2d').putImageData(sub, 0, 0);
      const wb = await new Promise(r => c.toBlob(r, 'image/webp', .92));
      const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(wb); });
      rows.push(JSON.stringify({ t, w, h, n: wb.size, b64 }));
    }
    return JSON.stringify({ W, H, cuts, rows });
  })()`);
  const r = JSON.parse(out);
  if (r.err) { console.log('ERR', r.err); ws.close(); p.kill(); process.exit(1); }
  console.log(`sheet ${r.W}x${r.H} cuts:`, JSON.stringify(r.cuts));
  for (const row of r.rows) {
    const d = JSON.parse(row), name = NAMES[d.t];
    fs.writeFileSync(path.join(ROOT, 'assets', name + '.webp'), Buffer.from(d.b64.split(',')[1], 'base64'));
    console.log(`${name}.webp  ${d.w}x${d.h}  ${d.n}B`);
  }
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
