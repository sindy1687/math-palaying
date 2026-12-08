/* 補轉：動態模板要 .webp 但只剩原圖的檔案（誤刪後還原的 jpg/png） */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = path.join(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FILES = [['assets/src-sheets/xq_port_src.jpg', 'assets/mb/xq_map_port.webp'],
  ['assets/src-sheets/xq_star_src.png', 'assets/mb/xq_star.webp', 400]];
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9437', '--user-data-dir=' + path.join(__dirname, 'results', '_wf' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9437/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  for (const [f, out, maxW] of FILES) {
    const url = await ev(`(async()=>{const img=new Image();img.src=${JSON.stringify(f)};await img.decode();const c=document.createElement('canvas');
      const mw=${maxW || 0},sc=mw&&img.naturalWidth>mw?mw/img.naturalWidth:1;
      c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/webp',0.95)})()`);
    if (!String(url).startsWith('data:image/webp')) { console.log('FAIL', f, String(url).slice(0, 80)); continue; }
    fs.writeFileSync(path.join(ROOT, out), Buffer.from(url.split(',')[1], 'base64'));
    console.log('ok', out, fs.statSync(path.join(ROOT, out)).size, 'B');
  }
  ws.close(); p.kill(); process.exit(0);
})();
