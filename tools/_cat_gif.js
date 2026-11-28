/* 橘貓五格 sprite → 透明背景無限循環 GIF
   五張 cat{0..4}.webp（坐好/抬爪/伸懶腰/趴下/瞇眼）以腳底對齊貼上共同畫布，
   Node 端做 256 色量化 + LZW 編碼，每格獨立延遲、disposal=2（換格前清畫面）。
   node tools/_cat_gif.js
   需要 node _srv.js 在 8765 跑（用 http 載入 webp）。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9361;
const ROOT = path.resolve(__dirname, '..');
const SRC = 'http://127.0.0.1:8765/index.html';
const OUT_W = 250, OUT_H = 235;                    // GIF 畫布（由 415×390 對齊畫布縮小）
const SEQ = [0, 1, 2, 3, 4, 3, 2, 1];              // 播放順序（格號）
const DELAY = [500, 170, 320, 190, 1200, 190, 210, 160]; // 每格毫秒

const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, SRC], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await send('Page.enable'); await sleep(1500);

  const frames = await ev(`(async function(){
    const CW = 415, CH = 390;
    const imgs = await Promise.all([0,1,2,3,4].map(i => new Promise((res, rej) => {
      const im = new Image(); im.onload = () => res(im); im.onerror = rej;
      im.src = 'assets/cat' + i + '.webp';
    })));
    const out = [];
    for (const im of imgs) {
      /* 415×390 對齊畫布：腳底貼齊、水平置中，再縮到 ${OUT_W}×${OUT_H} */
      const a = document.createElement('canvas'); a.width = CW; a.height = CH;
      const ax = a.getContext('2d');
      ax.drawImage(im, (CW - im.naturalWidth) / 2, CH - im.naturalHeight);
      const b = document.createElement('canvas'); b.width = ${OUT_W}; b.height = ${OUT_H};
      const bx = b.getContext('2d'); bx.imageSmoothingQuality = 'high';
      bx.drawImage(a, 0, 0, ${OUT_W}, ${OUT_H});
      const d = bx.getImageData(0, 0, ${OUT_W}, ${OUT_H}).data;
      let bin = ''; for (let i = 0; i < d.length; i += 8192) bin += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
      out.push(btoa(bin));
    }
    return out;
  })()`);
  p.kill();

  /* ---------- GIF89a 編碼 ---------- */
  const W = OUT_W, H = OUT_H;
  /* 全域調色盤：index 0 = 透明，1..252 = 6R×7G×6B 均勻色格 */
  const pal = new Uint8Array(256 * 3);
  for (let r = 0; r < 6; r++) for (let g = 0; g < 7; g++) for (let b = 0; b < 6; b++) {
    const i = 1 + (r * 7 + g) * 6 + b;
    pal[i * 3] = Math.round(r * 255 / 5); pal[i * 3 + 1] = Math.round(g * 255 / 6); pal[i * 3 + 2] = Math.round(b * 255 / 5);
  }
  const quant = rgba => {
    const idx = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
      if (rgba[i + 3] < 128) { idx[j] = 0; continue; }
      const r = Math.min(5, rgba[i] * 6 >> 8), g = Math.min(6, rgba[i + 1] * 7 >> 8), b = Math.min(5, rgba[i + 2] * 6 >> 8);
      idx[j] = 1 + (r * 7 + g) * 6 + b;
    }
    return idx;
  };
  /* GIF LZW（min code 8） */
  const lzw = pix => {
    const MCS = 8, CLEAR = 256, EOI = 257;
    let dict, dictSize, codeSize; const out = [];
    let cur = 0, curBits = 0;
    const emit = c => { cur |= c << curBits; curBits += codeSize; while (curBits >= 8) { out.push(cur & 255); cur >>= 8; curBits -= 8; } };
    const reset = () => { dict = new Map(); dictSize = EOI + 1; codeSize = MCS + 1; };
    reset(); emit(CLEAR);
    let prefix = pix[0];
    for (let i = 1; i < pix.length; i++) {
      const k = pix[i], key = prefix * 256 + k;
      if (dict.has(key)) prefix = dict.get(key);
      else {
        emit(prefix); dict.set(key, dictSize++);
        if (dictSize === (1 << codeSize) + 1 && codeSize < 12) codeSize++; // decoder 字典慢一格，滿 2^n 才升位
        if (dictSize === 4096) { emit(CLEAR); reset(); }
        prefix = k;
      }
    }
    emit(prefix); emit(EOI);
    if (curBits > 0) out.push(cur & 255);
    return out;
  };
  const bytes = [];
  const push = (...b) => bytes.push(...b);
  const pushStr = s => { for (const c of s) bytes.push(c.charCodeAt(0)); };
  pushStr('GIF89a');
  push(W & 255, W >> 8, H & 255, H >> 8, 0xF7, 0, 0);          // LSD：全域 256 色盤
  bytes.push(...pal);                                          // GCT
  pushStr('!'); push(0xFF, 11); pushStr('NETSCAPE2.0'); push(3, 1, 0, 0, 0); // 無限循環
  const raws = frames.map(f => Buffer.from(f, 'base64'));
  SEQ.forEach((fi, n) => {
    const delay = Math.round(DELAY[n] / 10);
    push(0x21, 0xF9, 4, (2 << 2) | 1, delay & 255, delay >> 8, 0, 0); // GCE：disposal=2 清畫、透明 index 0
    push(0x2C, 0, 0, 0, 0, W & 255, W >> 8, H & 255, H >> 8, 0);      // 全幅影像
    push(8);                                                        // LZW min code
    const data = lzw(quant(raws[fi]));
    for (let i = 0; i < data.length; i += 255) push(Math.min(255, data.length - i), ...data.slice(i, i + 255));
    push(0);
  });
  push(0x3B);
  const out = path.join(ROOT, 'assets', 'pet-cat-anim.gif');
  fs.writeFileSync(out, Buffer.from(bytes));
  console.log('saved', out, Buffer.from(bytes).length, 'bytes');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
