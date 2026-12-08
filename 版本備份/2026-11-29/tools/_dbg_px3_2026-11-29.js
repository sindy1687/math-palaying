const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=900,700', '--remote-debugging-port=9384', '--user-data-dir=' + path.join(__dirname, 'results', '_px5' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9384/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  await send('Page.enable');  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  await ev(`(async()=>{const c=document.createElement('canvas');c.width=900;c.height=700;c.style.position='fixed';c.style.inset='0';c.style.zIndex=99999;document.body.appendChild(c);const g=c.getContext('2d');g.fillStyle='#2a4a7a';g.fillRect(0,0,900,700);const names=['mb_fox','mb_bun','mb_owlbig','mb_hedge','mb_bell','mb_cane','mb_snowflake','mb_sock','mb_snowfox','mb_snowbun','mb_house','mb_sleigh'];const ims=await Promise.all(names.map(n=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='assets/mb/'+n+'.png'})));ims.forEach((im,k)=>{const x=(k%4)*225,y=((k/4)|0)*233;g.drawImage(im,x+((225-im.width)/2|0),y+((233-im.height)/2|0),Math.min(im.width,225),Math.min(im.height,233))});return 'ok'})()`);
  await sleep(300);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', 'mb_grid.png'), Buffer.from(r.result.data, 'base64'));
  ws.close(); p.kill(); process.exit(0);
})();
