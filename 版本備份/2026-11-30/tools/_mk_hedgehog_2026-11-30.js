/* 刺蝟老師 8 張 PNG → 6 姿勢 webp dataURI，輸出 GIMG 程式碼 */
const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const POSE = { idle: '03.png', wave: '22.png', talk: '23.png', happy: '24.png', rest: '26.png', think: '27.png', sad: '28.png', party: '30.png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9398', '--user-data-dir=' + path.join(__dirname, 'results', '_hg' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9398/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  const gimg = {}, dim = {};
  for (const [pose, f] of Object.entries(POSE)) {
    const r = await ev(`(async()=>{const img=new Image();img.src='assets/items/${f}';await img.decode();const s=Math.min(1,230/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.round(img.naturalWidth*s),h=Math.round(img.naturalHeight*s);const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);return w+'x'+h+'|'+c.toDataURL('image/webp',0.9)})()`);
    const [dwh, uri] = String(r).split('|'); const [w, h] = dwh.split('x').map(Number);
    gimg[pose] = uri; dim[pose] = [w, h];
    console.log(pose, f, '→', w + 'x' + h, Math.round(uri.length / 1024) + 'KB');
  }
  const js = `GIMG.hedgehog = ${JSON.stringify(gimg)};\nif (typeof GIMG_DIM !== 'undefined') GIMG_DIM.hedgehog = ${JSON.stringify(dim)};`;
  fs.writeFileSync(path.join(__dirname, 'results', '_hedgehog_gimg.js'), js);
  console.log('written results/_hedgehog_gimg.js', Math.round(js.length / 1024) + 'KB');
  ws.close(); p.kill(); process.exit(0);
})();
