const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ITEMS = path.join(__dirname, '..', 'assets', 'items');
const BASE = 'ChatGPT 圖像 2026年11月28日 下午10_34_15_';
const ROW = { 1: 'leaf', 2: 'flower_pink', 3: 'flower_blue', 4: 'flower_purple' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9396', '--user-data-dir=' + path.join(__dirname, 'results', '_lw' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9396/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  for (const [row, name] of Object.entries(ROW)) for (let col = 1; col <= 4; col++) {
    let f = `${BASE}${row}-${col}_180x180.png`;
    if (!fs.existsSync(path.join(ITEMS, f))) f = `${BASE}${row}-${col}_180x180 (1).png`;
    if (!fs.existsSync(path.join(ITEMS, f))) { console.log('MISS', row, col); continue; }
    const url = await ev(`(async()=>{const img=new Image();img.src=${JSON.stringify('assets/items/' + f)};await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',0.95)})()`);
    if (!String(url).startsWith('data:image/webp')) { console.log('FAIL', f); continue; }
    const out = `${name}_${col}.webp`;
    fs.writeFileSync(path.join(ITEMS, out), Buffer.from(url.split(',')[1], 'base64'));
    console.log('ok', out, fs.statSync(path.join(ITEMS, out)).size, 'B');
  }
  ws.close(); p.kill(); process.exit(0);
})();
