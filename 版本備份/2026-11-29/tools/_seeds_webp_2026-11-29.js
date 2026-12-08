const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ITEMS = path.join(__dirname, '..', 'assets', 'items');
const MAP = {
  'a18b11d8-f083-40ae-8342-4936790a2b1e_1-1_180x180.png': 'seed_carrot.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_1-2_180x180.png': 'seed_potato.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_1-3_180x180.png': 'seed_corn.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_1-4_180x180.png': 'seed_tomato.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_2-1_180x180.png': 'seed_eggplant.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_2-2_180x180.png': 'seed_cabbage.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_2-3_180x180.png': 'seed_broccoli.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_2-4_180x180.png': 'seed_cucumber.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_3-1_180x180.png': 'seed_pumpkin.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_3-2_180x180.png': 'seed_berry.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_3-3_180x180.png': 'seed_star.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_4-1_180x180.png': 'tool_watering.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_4-2_180x180.png': 'tool_trowel.webp',
  'a18b11d8-f083-40ae-8342-4936790a2b1e_4-3_180x180.png': 'tool_hoe.webp',
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9393', '--user-data-dir=' + path.join(__dirname, 'results', '_sw' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9393/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  for (const [src, out] of Object.entries(MAP)) {
    const url = await ev(`(async()=>{const img=new Image();img.src=${JSON.stringify('assets/items/' + src)};await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',0.95)})()`);
    if (!String(url).startsWith('data:image/webp')) { console.log('FAIL', src); continue; }
    fs.writeFileSync(path.join(ITEMS, out), Buffer.from(url.split(',')[1], 'base64'));
    console.log('ok', out, fs.statSync(path.join(ITEMS, out)).size, 'B');
  }
  ws.close(); p.kill(); process.exit(0);
})();
