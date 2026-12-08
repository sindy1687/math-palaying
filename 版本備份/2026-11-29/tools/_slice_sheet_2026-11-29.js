/* 通用素材表切圖：node tools/_slice_sheet.js <來源png> <欄數> <列數> <名稱json陣列(null=略過)> [輸出前綴]
   與 _slice_village.js 相同的去背／連通元件／歸格流程。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9344 + (Date.now() % 500 | 0);
const ROOT = path.resolve(__dirname, '..');
const [ , , SRCP, COLS_, ROWS_, NAMES_J, MODE = 'black'] = process.argv, COLS = +COLS_, ROWS = +ROWS_, WHITE = MODE === 'white';
const SRC = pathToFileURL(path.resolve(SRCP)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = JSON.parse(NAMES_J);
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${require('os').tmpdir()}/slice-chrome-${Date.now()}`, `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  const out = await ev(`(async function(){
    for (let i = 0; i < 40 && !document.images[0]; i++) await new Promise(r => setTimeout(r, 250));
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, TW = W / ${COLS}, TH = H / ${ROWS};
    const c0 = document.createElement('canvas'); c0.width = W; c0.height = H;
    const ctx = c0.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
    const idata = ctx.getImageData(0, 0, W, H), d = idata.data, n = W * H;
    if (${WHITE}) for (let i = 0; i < n; i++) { const a = d[i * 4 + 3] / 255; for (let q = 0; q < 3; q++) d[i * 4 + q] = 255 + (d[i * 4 + q] - 255) * a; d[i * 4 + 3] = 255; }
    const BG = 44, FEATHER = 95, PAD = 8, maxc = i => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    const WHITE = ${WHITE}, minc = i => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]), isbg = i => WHITE ? minc(i) >= 232 : maxc(i) <= BG;
    const bg = new Uint8Array(n), NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    /* 原圖若自帶 alpha（半透明以上比例）就直接用；否則黑底 flood-fill */
    let alphaN = 0; for (let i = 0; i < n; i += 7) if (d[i * 4 + 3] < 250) alphaN++;
    const useAlpha = !${WHITE} && alphaN * 7 / n > .05;
    if (useAlpha) { for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 16) bg[i] = 1; }
    else {
      const q = [];
      for (let i = 0; i < W; i++) for (const y of [0, H - 1]) { const p = y * W + i; if (isbg(p)) { bg[p] = 1; q.push(p); } }
      for (let j = 0; j < H; j++) for (const x of [0, W - 1]) { const p = j * W + x; if (!bg[p] && isbg(p)) { bg[p] = 1; q.push(p); } }
      while (q.length) { const i = q.pop(), cx = i % W, cy = i / W | 0;
        for (const [dx, dy] of NB) { const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx;
          if (!bg[j] && isbg(j)) { bg[j] = 1; q.push(j); } } }
      const near = i => { const cx = i % W, cy = i / W | 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (bg[ny * W + nx]) return true; } return false; };
      for (let i = 0; i < n; i++) {
        if (bg[i]) { d[i * 4 + 3] = 0; continue; }
        if (near(i)) {
          if (WHITE) { const a = Math.max(24, Math.min(255, (255 - minc(i)) * 255 / 70)), k = 255 / a; for (let q = 0; q < 3; q++) d[i * 4 + q] = Math.max(0, Math.min(255, 255 - (255 - d[i * 4 + q]) * k)); d[i * 4 + 3] = a; }
          else { const c = maxc(i), a = Math.min(255, c * 255 / FEATHER), k = a ? 255 / a : 0;
          d[i * 4] = Math.min(255, d[i * 4] * k); d[i * 4 + 1] = Math.min(255, d[i * 4 + 1] * k); d[i * 4 + 2] = Math.min(255, d[i * 4 + 2] * k); d[i * 4 + 3] = a; } }
      }
    }
    /* 3) 連通元件（用 bg mask，不看 alpha） */
    const lab = new Int32Array(n).fill(-1), comps = [];
    for (let i = 0; i < n; i++) {
      if (bg[i] || lab[i] >= 0) continue;
      const ci = comps.length, st = [i]; lab[i] = ci;
      let x0 = W, y0 = H, x1 = -1, y1 = -1, area = 0, sx = 0, sy = 0;
      while (st.length) { const j = st.pop(), cx = j % W, cy = j / W | 0; area++; sx += cx; sy += cy;
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
        for (const [dx, dy] of NB) { const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx;
          if (!bg[k] && lab[k] < 0) { lab[k] = ci; st.push(k); } } }
      comps.push({ x0, y0, x1, y1, area, cx: sx / area, cy: sy / area });
    }
    /* 4) 依中心點歸格 */
    const cells = Array.from({ length: ${COLS * ROWS} }, () => []);
    for (const c of comps) {
      const cell = Math.min(${COLS - 1}, c.cx / TW | 0) + ${COLS} * Math.min(${ROWS - 1}, c.cy / TH | 0);
      cells[cell].push(c);
    }
    /* 5) 逐格裁切輸出 */
    const rows = [];
    for (let t = 0; t < ${COLS * ROWS}; t++) {
      if (!cells[t].length) { rows.push('cell ' + t + ' EMPTY'); continue; }
      const main = cells[t].reduce((m, c) => c.area > m.area ? c : m), GAP = 30;
      cells[t] = cells[t].filter(c => c === main || (c.x0 <= main.x1 + GAP && c.x1 >= main.x0 - GAP && c.y0 <= main.y1 + GAP && c.y1 >= main.y0 - GAP));
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (const c of cells[t]) { if (c.x0 < x0) x0 = c.x0; if (c.x1 > x1) x1 = c.x1; if (c.y0 < y0) y0 = c.y0; if (c.y1 > y1) y1 = c.y1; }
      x0 = Math.max(0, x0 - PAD); y0 = Math.max(0, y0 - PAD); x1 = Math.min(W - 1, x1 + PAD); y1 = Math.min(H - 1, y1 + PAD);
      const w = x1 - x0 + 1, h = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').putImageData(idata, -x0, -y0, x0, y0, w, h);
      const wb = await new Promise(r => c.toBlob(r, 'image/webp', .92));
      const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(wb); });
      rows.push(JSON.stringify({ t, w, h, n: wb.size, cc: cells[t].length, b64 }));
    }
    return JSON.stringify({ W, H, rows, dbg: [useAlpha, alphaN * 7 / n, Array.from(d.slice(0, 8)), WHITE, bg.reduce((a, b) => a + b, 0) / n] });
  })()`);
  const r = JSON.parse(out);
  console.log(`sheet ${r.W}x${r.H}`, JSON.stringify(r.dbg));
  for (const row of r.rows) {
    if (row.startsWith('cell')) { console.log(row); continue; }
    const d = JSON.parse(row), name = NAMES[d.t]; if (!name) continue;
    fs.writeFileSync(path.join(ROOT, 'assets', name + '.webp'), Buffer.from(d.b64.split(',')[1], 'base64'));
    console.log(`${name}.webp  ${d.w}x${d.h}  ${d.n}B  comps:${d.cc}`);
  }
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
