/* 逐格逐元件切圖：node tools/_slice_comps.js <來源png> <欄數> <列數> <名稱json> [門檻]
   與 _slice_grid 相同做法，但每格內每個夠大的連通元件各存一張：
   元件依 y 排序輸出 <名稱>-t.webp、<名稱>-b.webp（蛋殼上蓋/下碗）。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9356;
const ROOT = path.resolve(__dirname, '..');
const [, , SRCP, COLS_, ROWS_, NAMES_J, THR_ = '16'] = process.argv, COLS = +COLS_, ROWS = +ROWS_, THR = +THR_;
const SRC = pathToFileURL(path.resolve(SRCP)).href;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NAMES = JSON.parse(NAMES_J);
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  const out = await ev(`(async function(){
    const img = document.images[0]; await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight, CW = Math.floor(W / ${COLS}), CH = Math.floor(H / ${ROWS});
    const c0 = document.createElement('canvas'); c0.width = W; c0.height = H;
    const ctx = c0.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
    const idata = ctx.getImageData(0, 0, W, H), d = idata.data;
    const rows = [];
    for (let t = 0; t < ${COLS * ROWS}; t++) {
      const gx = t % ${COLS}, gy = t / ${COLS} | 0;
      const x0 = gx * CW, y0 = gy * CH, x1 = Math.min(W, x0 + CW) - 1, y1 = Math.min(H, y0 + CH) - 1;
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1, n = cw * ch;
      let opaqueN = 0; for (let i = 0; i < n; i += 9) if (d[((y0 + (i / cw | 0)) * W + x0 + i % cw) * 4 + 3] > 245) opaqueN++;
      const WHITE = opaqueN * 9 / n > .9;
      const bgm = new Uint8Array(n);
      if (WHITE) {
        const minc = p => Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]);
        const q = [];
        for (let x = 0; x < cw; x++) for (const y of [0, ch - 1]) { const i = y * cw + x, p = (y0 + y) * W + x0 + x; if (minc(p) >= 235) { bgm[i] = 1; q.push(i); } }
        for (let y = 0; y < ch; y++) for (const x of [0, cw - 1]) { const i = y * cw + x, p = (y0 + y) * W + x0 + x; if (!bgm[i] && minc(p) >= 235) { bgm[i] = 1; q.push(i); } }
        while (q.length) { const i = q.pop(), cx = i % cw, cy = i / cw | 0;
          for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue; const j = ny * cw + nx;
            const p = (y0 + ny) * W + x0 + nx;
            if (!bgm[j] && minc(p) >= 235) { bgm[j] = 1; q.push(j); } } }
        for (let i = 0; i < n; i++) { const p = (y0 + (i / cw | 0)) * W + x0 + i % cw; if (bgm[i]) d[p * 4 + 3] = 0; }
      }
      const lab = new Int32Array(n).fill(-1), comps = [];
      for (let i = 0; i < n; i++) {
        const p = (y0 + (i / cw | 0)) * W + x0 + i % cw;
        if (bgm[i] || d[p * 4 + 3] < ${THR} || lab[i] >= 0) continue;
        const ci = comps.length, st = [i]; lab[i] = ci;
        let bx0 = cw, by0 = ch, bx1 = -1, by1 = -1, area = 0;
        while (st.length) { const j = st.pop(), cx = j % cw, cy = j / cw | 0; area++;
          if (cx < bx0) bx0 = cx; if (cx > bx1) bx1 = cx; if (cy < by0) by0 = cy; if (cy > by1) by1 = cy;
          for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue; const k = ny * cw + nx;
            const q = (y0 + ny) * W + x0 + nx;
            if (lab[k] < 0 && d[q * 4 + 3] >= ${THR}) { lab[k] = ci; st.push(k); } } }
        comps.push({ bx0, by0, bx1, by1, area });
      }
      const keep = comps.filter(c => c.area > 150).sort((a, b) => a.by0 - b.by0);
      if (!keep.length) { rows.push('cell ' + t + ' EMPTY'); continue; }
      const parts = [];
      for (const k of keep) {
        const ki = comps.indexOf(k);
        const PAD = 6, ax0 = Math.max(0, k.bx0 - PAD), ay0 = Math.max(0, k.by0 - PAD), ax1 = Math.min(cw - 1, k.bx1 + PAD), ay1 = Math.min(ch - 1, k.by1 + PAD);
        const w = ax1 - ax0 + 1, h = ay1 - ay0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h;
        const cx2 = c.getContext('2d');
        const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
        const tctx = tmp.getContext('2d'); tctx.drawImage(c0, x0 + ax0, y0 + ay0, w, h, 0, 0, w, h);
        const id2 = tctx.getImageData(0, 0, w, h), dd = id2.data;
        /* 只保留此元件的像素（其他元件挖掉）＋邊緣羽化 */
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const gi = (ay0 + y) * cw + ax0 + x;
          const m = Math.min(x + 1, w - x, y + 1, h - y);
          dd[(y * w + x) * 4 + 3] = lab[gi] === ki ? Math.round(dd[(y * w + x) * 4 + 3] * Math.min(1, m / 4)) : 0;
        }
        cx2.putImageData(id2, 0, 0);
        const wb = await new Promise(r => c.toBlob(r, 'image/webp', .92));
        const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(wb); });
        parts.push({ w, h, n: wb.size, b64 });
      }
      rows.push(JSON.stringify({ t, parts }));
    }
    return JSON.stringify({ W, H, rows });
  })()`);
  const r = JSON.parse(out);
  console.log(`sheet ${r.W}x${r.H}`);
  const SUF = ['t', 'b', 'c', 'd'];
  for (const row of r.rows) {
    if (row.startsWith('cell')) { console.log(row); continue; }
    const dd = JSON.parse(row), name = NAMES[dd.t]; if (!name) continue;
    dd.parts.forEach((pt, j) => {
      const fn = `${name}-${SUF[j] || j}.webp`;
      fs.writeFileSync(path.join(ROOT, 'assets', fn), Buffer.from(pt.b64.split(',')[1], 'base64'));
      console.log(`${fn}  ${pt.w}x${pt.h}  ${pt.n}B`);
    });
  }
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
