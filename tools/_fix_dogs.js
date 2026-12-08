/* 聖誕狗狗格清理：只留最大連通塊（去鄰格漏件）＋邊緣紅黃描邊剝除 → 重拼 1×10 動畫條
   執行：node _srv.js 開著 → node tools/_fix_dogs.js */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DOGS = [
  ['pet_dogx_santa', 'pet_dogx_wave', 'pet_dogx_bow', 'pet_dogx_holly', 'pet_dogx_deer', 'pet_dogx_sleep', 'pet_dogx_scarf', 'pet_dogx_sad', 'pet_dogx_run', 'pet_dogx_bell'],
  ['pet_dogy_gift', 'pet_dogy_santa', 'pet_dogy_wave', 'pet_dogy_deer', 'pet_dogy_bow', 'pet_dogy_sleep', 'pet_dogy_holly', 'pet_dogy_bow2', 'pet_dogy_run', 'pet_dogy_belly'],
];

const PAGE_JS = `
async function cleanDog(url) {
  const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const W = img.naturalWidth, H = img.naturalHeight;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const D = g.getImageData(0, 0, W, H), P = D.data, N = W * H;
  // 1) 最大連通塊
  const lbl = new Int32Array(N).fill(-1); let best = -1, bestN = 0;
  for (let s = 0; s < N; s++) {
    if (P[s * 4 + 3] < 10 || lbl[s] >= 0) continue;
    const q = [s], id = s; let cnt = 0;
    while (q.length) { const j = q.pop(); if (lbl[j] >= 0 || P[j * 4 + 3] < 10) continue; lbl[j] = id; cnt++;
      const x = j % W, y = (j / W) | 0;
      if (x > 0) q.push(j - 1); if (x < W - 1) q.push(j + 1); if (y > 0) q.push(j - W); if (y < H - 1) q.push(j + W); }
    if (cnt > bestN) { bestN = cnt; best = id; }
  }
  for (let j = 0; j < N; j++) if (lbl[j] !== best) P[j * 4 + 3] = 0;
  // 2) 邊緣描邊剝除：從透明鄰接像素 BFS，剝除「飽和紅黃」像素，最深 7px
  const rim = j => { const i = j * 4, R = P[i], G = P[i + 1], B = P[i + 2];
    return (R - G > 85 && R - B > 110) || (G - B > 120 && R - G < 90); };
  const depth = new Uint8Array(N).fill(255), q = [];
  for (let j = 0; j < N; j++) {
    if (P[j * 4 + 3] < 10) continue;
    const x = j % W, y = (j / W) | 0;
    if ((x > 0 && P[(j - 1) * 4 + 3] < 10) || (x < W - 1 && P[(j + 1) * 4 + 3] < 10) || (y > 0 && P[(j - W) * 4 + 3] < 10) || (y < H - 1 && P[(j + W) * 4 + 3] < 10)) {
      if (rim(j)) { P[j * 4 + 3] = 0; depth[j] = 1; q.push(j); } else depth[j] = 0; }
  }
  while (q.length) { const j = q.shift(), d = depth[j]; if (d >= 7) continue;
    const x = j % W, y = (j / W) | 0;
    for (const nb of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1]) {
      if (nb < 0 || depth[nb] !== 255 || P[nb * 4 + 3] < 10 || !rim(nb)) continue;
      P[nb * 4 + 3] = 0; depth[nb] = d + 1; q.push(nb); } }
  // 3) 也清掉剝除後新暴露、仍像描邊的一輪
  for (let j = 0; j < N; j++) {
    if (P[j * 4 + 3] < 10) continue;
    const x = j % W, y = (j / W) | 0;
    const edge = (x > 0 && P[(j - 1) * 4 + 3] < 10) || (x < W - 1 && P[(j + 1) * 4 + 3] < 10) || (y > 0 && P[(j - W) * 4 + 3] < 10) || (y < H - 1 && P[(j + W) * 4 + 3] < 10);
    if (edge && rim(j)) P[j * 4 + 3] = 0; }
  g.putImageData(D, 0, 0);
  // 4) 內容 bbox 裁邊
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (P[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0) { x0 = 0; x1 = W - 1; y0 = 0; y1 = H - 1; }
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}
async function strip(urls) {
  const ims = await Promise.all(urls.map(u => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; })));
  const W = Math.max(...ims.map(i => i.naturalWidth)), H = Math.max(...ims.map(i => i.naturalHeight));
  const cv = document.createElement('canvas'); cv.width = W * ims.length; cv.height = H;
  const g = cv.getContext('2d'); ims.forEach((im, i) => g.drawImage(im, i * W + ((W - im.naturalWidth) / 2 | 0), H - im.naturalHeight));
  return W + 'x' + H + '|' + cv.toDataURL('image/png');
}
`;

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9379', '--user-data-dir=' + path.join(__dirname, 'results', '_fd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9379/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.text); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  await ev(PAGE_JS + '\n1');
  const dir = path.join(__dirname, '..', 'assets', 'items');
  for (const [di, names] of DOGS.entries()) {
    const urls = [];
    for (const n of names) {
      const b64 = await ev(`cleanDog('assets/items/${n}.png')`);
      if (typeof b64 !== 'string' || !b64.startsWith('data:')) { console.log(n, 'FAIL', b64); continue; }
      const out = path.join(dir, n + '.png');
      fs.writeFileSync(out, Buffer.from(b64.split(',')[1], 'base64'));
      urls.push('assets/items/' + n + '.png');
    }
    const res = await ev(`strip(${JSON.stringify(urls)})`);
    const [dim, data] = res.split('|');
    fs.writeFileSync(path.join(dir, (di === 0 ? 'pet_dogx_anim' : 'pet_dogy_anim') + '.png'), Buffer.from(data, 'base64'));
    console.log(di === 0 ? 'pet_dogx_anim.png' : 'pet_dogy_anim.png', dim);
  }
  ws.close(); p.kill(); process.exit(0);
})();
