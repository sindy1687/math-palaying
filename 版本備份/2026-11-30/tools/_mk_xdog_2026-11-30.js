/* 聖誕狗 5 張 → assets/pet-xdog1..5.webp */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DIR = 'assets/mb/line_stickers/';
const FILES = ['6.png', '033.png', '021.png', '45sd.png', '54242.png']; // 1坐鹿角 2揮圍巾 3聖誕帽 4蝴蝶結撲跳 5毯子睡
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9402', '--user-data-dir=' + path.join(__dirname, 'results', '_xd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9402/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  for (let i = 0; i < FILES.length; i++) {
    const r = await ev(`(async()=>{const img=new Image();img.src=${JSON.stringify(DIR + FILES[i])};await img.decode();const s=Math.min(1,230/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.round(img.naturalWidth*s),h=Math.round(img.naturalHeight*s);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);return w+'x'+h+'|'+c.toDataURL('image/webp',0.9)})()`);
    const [dwh, uri] = String(r).split('|');
    const out = `assets/pet-xdog${i + 1}.webp`;
    fs.writeFileSync(path.join(__dirname, '..', out), Buffer.from(uri.split(',')[1], 'base64'));
    console.log('ok', out, dwh, fs.statSync(path.join(__dirname, '..', out)).size, 'B');
  }
  ws.close(); p.kill(); process.exit(0);
})();
