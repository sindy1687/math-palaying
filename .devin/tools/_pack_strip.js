/* 把 {name}-run/sit/jump.webp 三格合併成跑步循環長條圖 ani-{name}.webp：
   統一格高（上限 MAXH）、格寬按各 frame 的 alpha 質心對齊（尾巴等突出物不會讓身體跳動）。
   輸出同時印出每隻的格寬/格高，給 loader 用 aspect-ratio。
   node tools/_pack_strip.js  （需先開 node _srv.js） */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9351;
const ROOT = path.resolve(__dirname, '..');
const ANI = ['bunny', 'fox', 'bear', 'deer', 'capy'], MAXH = 360;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, 'http://localhost:8765/assets/bunny-run.webp'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(600);
  const out = await ev(`(async function(){
    const ANI = ${JSON.stringify(ANI)}, MAXH = ${MAXH};
    const load = n => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = '/assets/' + n + '.webp'; });
    const meta = {}, rows = [];
    for (const a of ANI) {
      const fr = await Promise.all(['run', 'sit', 'jump'].map(p => load(a + '-' + p)));
      /* 每格高度 = 三張最大高度（上限 MAXH），等比縮放 */
      const cellH = Math.min(MAXH, Math.max(...fr.map(i => i.naturalHeight)));
      const s = cellH / Math.max(...fr.map(i => i.naturalHeight));
      /* 各張的 alpha 質心 x（縮放後座標） */
      const info = fr.map(im => {
        const w = im.naturalWidth * s | 0 || 1, h = im.naturalHeight * s | 0 || 1;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
        const d = x.getImageData(0, 0, w, h).data; let sx = 0, sa = 0;
        for (let yy = 0; yy < h; yy += 2) for (let xx = 0; xx < w; xx += 2) { const al = d[(yy * w + xx) * 4 + 3]; sx += al * xx; sa += al; }
        return { im, w, h, cx: sa ? sx / sa : w / 2 };
      });
      /* 格寬：質心置中，左右突出量取最大 */
      const cellW = Math.ceil(2 * Math.max(...info.map(o => Math.max(o.cx, o.w - o.cx)))) + 6;
      const c = document.createElement('canvas'); c.width = cellW * 3; c.height = cellH;
      const ctx = c.getContext('2d');
      info.forEach((o, i) => ctx.drawImage(o.im, i * cellW + cellW / 2 - o.cx, cellH - o.h, o.w, o.h));
      const wb = await new Promise(r => c.toBlob(r, 'image/webp', .88));
      const b64 = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(wb); });
      meta[a] = { cw: cellW, ch: cellH };
      rows.push(JSON.stringify({ a, b64, n: wb.size }));
    }
    return JSON.stringify({ meta, rows });
  })()`);
  const r = JSON.parse(out);
  for (const row of r.rows) {
    const d = JSON.parse(row);
    fs.writeFileSync(path.join(ROOT, 'assets', 'ani-' + d.a + '.webp'), Buffer.from(d.b64.split(',')[1], 'base64'));
    console.log(`ani-${d.a}.webp  ${r.meta[d.a].cw * 3}x${r.meta[d.a].ch}  cell ${r.meta[d.a].cw}x${r.meta[d.a].ch}  ${d.n}B`);
  }
  console.log('META ' + JSON.stringify(r.meta));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
