/* line_stickers 黃狗 8 張 → GIMG 姿勢 dataURI */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DIR = 'assets/mb/line_stickers/';
const POSE = { idle: '02.png', wave: '03.png', talk: '07.png', happy: '05.png', think: '04.png', rest: '06.png', sad: '08.png', lie: '01.png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9400', '--user-data-dir=' + path.join(__dirname, 'results', '_dg' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9400/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  const gimg = {}, dim = {};
  for (const [pose, f] of Object.entries(POSE)) {
    const r = await ev(`(async()=>{const img=new Image();img.src=${JSON.stringify(DIR + f)};await img.decode();const s=Math.min(1,230/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.round(img.naturalWidth*s),h=Math.round(img.naturalHeight*s);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);return w+'x'+h+'|'+c.toDataURL('image/webp',0.9)})()`);
    const [dwh, uri] = String(r).split('|');
    gimg[pose] = uri; dim[pose] = dwh.split('x').map(Number);
    console.log(pose, f, '→', dwh, Math.round(uri.length / 1024) + 'KB');
  }
  const js = `GIMG.dog = ${JSON.stringify(gimg)};\nif (typeof GIMG_DIM !== 'undefined') GIMG_DIM.dog = ${JSON.stringify(dim)};`;
  fs.writeFileSync(path.join(__dirname, 'results', '_dog_gimg.js'), js);
  console.log('written', Math.round(js.length / 1024) + 'KB');
  ws.close(); p.kill(); process.exit(0);
})();
