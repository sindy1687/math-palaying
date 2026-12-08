const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ITEMS = path.join(__dirname, '..', 'assets', 'items');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9391', '--user-data-dir=' + path.join(__dirname, 'results', '_tw' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9391/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  const files = fs.readdirSync(ITEMS).filter(f => /^法鬥.*\.png$/i.test(f) && !f.includes(' (1)'));
  for (const f of files) {
    const src = 'assets/items/' + f;
    const url = await ev(`(async()=>{const img=new Image();img.src=${JSON.stringify(src)};await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;c.getContext('2d').drawImage(img,0,0);return c.toDataURL('image/webp',0.95)})()`);
    if (!String(url).startsWith('data:image/webp')) { console.log('FAIL', f); continue; }
    const out = f.replace(/\.png$/i, '.webp');
    fs.writeFileSync(path.join(ITEMS, out), Buffer.from(url.split(',')[1], 'base64'));
    console.log('ok', out, fs.statSync(path.join(ITEMS, out)).size, 'B');
  }
  ws.close(); p.kill(); process.exit(0);
})();
