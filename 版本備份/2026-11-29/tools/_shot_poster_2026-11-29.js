const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9391', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_ps' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9391/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();welcomeGate();return 1})()`);
  await sleep(800);
  console.log(await ev(`(function(){const c=document.getElementById('wgBall');if(!c)return 'no card';const r=c.getBoundingClientRect();const img=c.querySelector('.mb-poster img');return 'card='+Math.round(r.width)+'x'+Math.round(r.height)+' posterH='+(img?Math.round(img.getBoundingClientRect().height):'none')})()`));
  const card = await ev(`(function(){const c=document.getElementById('wgBall');const r=c.getBoundingClientRect();return JSON.stringify({x:r.left,y:r.top,w:r.width,h:r.height})})()`);
  const rc = JSON.parse(card);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, rc.x - 20), y: Math.max(0, rc.y - 20), width: rc.w + 40, height: rc.h + 40, scale: 1 } });
  fs.writeFileSync(path.join(__dirname, 'results', '_poster.png'), Buffer.from(r.result.data, 'base64'));
  console.log('saved _poster.png');
  ws.close(); p.kill(); process.exit(0);
})();
