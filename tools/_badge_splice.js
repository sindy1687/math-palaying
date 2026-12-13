/* 把切出的徽章貼圖繪進 M100 徽章表 assets/edc7fbfb941e.webp（128px 格，10x10）。
   用法：node tools/_badge_splice.js <dir> <prefix> <baseIndex> <count>
     例：node tools/_badge_splice.js tools/results/ani_new bd_cat_ 0 5
   檔名 <prefix>01..NN.webp，由左至右貼到線性格號 baseIndex+i（行優先）。
   需先開 node _srv.js。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9353;
const ROOT = path.resolve(__dirname, '..');
const [DIR, PREFIX, BASE, COUNT] = [process.argv[2], process.argv[3], +process.argv[4], +process.argv[5] || 5];
if (!DIR || !PREFIX || isNaN(BASE)) { console.log('usage: node tools/_badge_splice.js <dir> <prefix> <baseIndex> <count>'); process.exit(1); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const first = '/' + path.join(DIR, PREFIX + '01.webp').replace(/\\/g, '/');
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, 'http://localhost:8765' + first], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  const dir = '/' + DIR.replace(/\\/g, '/');
  const out = await ev(`(async function(){
    const load = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej('404 ' + src); im.src = src; });
    const sheet = await load('/assets/edc7fbfb941e.webp');
    const c = document.createElement('canvas'); c.width = sheet.naturalWidth; c.height = sheet.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(sheet, 0, 0);
    for (let i = 0; i < ${COUNT}; i++) {
      const im = await load('${dir}/${PREFIX}' + String(i + 1).padStart(2, '0') + '.webp');
      const cell = ${BASE} + i, cx = (cell % 10) * 128, cy = (cell / 10 | 0) * 128;
      x.clearRect(cx, cy, 128, 128); x.drawImage(im, cx, cy, 128, 128);
    }
    const wb = await new Promise(r => c.toBlob(r, 'image/webp', .92));
    const b64 = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(wb); });
    return JSON.stringify({ n: wb.size, b64 });
  })()`);
  const d = JSON.parse(out);
  fs.writeFileSync(path.join(ROOT, 'assets', 'edc7fbfb941e.webp'), Buffer.from(d.b64.split(',')[1], 'base64'));
  console.log(`edc7fbfb941e.webp spliced ${COUNT} badges at cell ${BASE}  ${d.n}B`);
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
