/* 把 fbd-{name}-{1..4}.webp 四格合併成水平 filmstrip fbd-{name}.webp（置中對齊）。
   node tools/_pack_badge.js  （需先開 node _srv.js） */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9352;
const ROOT = path.resolve(__dirname, '..');
const KEYS = process.argv[2] ? process.argv.slice(2) : ['leaf', 'star', 'moon', 'crown', 'rainbow'];
const PREF = process.argv[2] ? '' : 'fbd-'; /* 自訂名稱時直接用給的前綴 */
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, 'http://localhost:8765/assets/fbd-leaf-1.webp'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(600);
  const out = await ev(`(async function(){
    const KEYS = ${JSON.stringify(KEYS)};
    const load = n => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = '/assets/' + n + '.webp'; });
    const rows = [];
    for (const k of KEYS) {
      const fr = await Promise.all([1, 2, 3, 4].map(i => load('${PREF}' + k + '-' + i)));
      const cellW = Math.max(...fr.map(i => i.naturalWidth)), cellH = Math.max(...fr.map(i => i.naturalHeight));
      const c = document.createElement('canvas'); c.width = cellW * 4; c.height = cellH;
      const x = c.getContext('2d');
      fr.forEach((im, i) => x.drawImage(im, i * cellW + (cellW - im.naturalWidth) / 2 | 0, (cellH - im.naturalHeight) / 2 | 0));
      const wb = await new Promise(r => c.toBlob(r, 'image/webp', .92));
      const b64 = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(wb); });
      rows.push(JSON.stringify({ k, cellW, cellH, n: wb.size, b64 }));
    }
    return JSON.stringify(rows);
  })()`);
  for (const row of JSON.parse(out)) {
    const d = JSON.parse(row);
    fs.writeFileSync(path.join(ROOT, 'assets', PREF + d.k + '.webp'), Buffer.from(d.b64.split(',')[1], 'base64'));
    console.log(`${PREF}${d.k}.webp  ${d.cellW * 4}x${d.cellH}  ${d.n}B`);
  }
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
