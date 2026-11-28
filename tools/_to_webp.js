/* 把 assets/ 裡還在用 .png/.jpg 的圖轉成 .webp（無頭 Chrome canvas 編碼，alpha 會保留）。
   用法：node tools/_to_webp.js  →  產生同名 .webp，原始檔不動。 */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9341;
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const JOBS = [
  ['home-meadow.png', .9], ['home-meadow-wide.jpg', .82], ['farm-meadow-wide.jpg', .82],
  ['farm-watering-can.png', .92], ['village-watercolor.png', .86], ['potion-bottle-empty.png', .92],
  ['map-meadow.jpg', .82],
  ...Array.from({ length: 9 }, (_, i) => [`grade-wide-${i + 1}.jpg`, .82])
];
(async () => {
  const first = pathToFileURL(path.join(ROOT, 'assets', JOBS[0][0])).href;
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', `--remote-debugging-port=${PORT}`, first], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify((r.result.exceptionDetails.exception || {}).description || r.result.exceptionDetails.text)); return r.result.result.value; };
  await send('Page.enable'); await sleep(800);
  for (const [name, q] of JOBS) {
    const src = pathToFileURL(path.join(ROOT, 'assets', name)).href;
    const out = await ev(`(async function(){
      const blob = await (await fetch(${JSON.stringify(src)})).blob();
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      const wb = await new Promise(r => c.toBlob(r, 'image/webp', ${q}));
      const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(wb); });
      return JSON.stringify({ w: bmp.width, h: bmp.height, n: wb.size, b64 });
    })()`);
    const d = JSON.parse(out);
    const webpName = name.replace(/\.(png|jpe?g)$/i, '.webp');
    fs.writeFileSync(path.join(ROOT, 'assets', webpName), Buffer.from(d.b64.split(',')[1], 'base64'));
    const oldSize = fs.statSync(path.join(ROOT, 'assets', name)).size;
    console.log(`${name} ${oldSize} -> ${webpName} ${d.n}  (${d.w}x${d.h})`);
  }
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
