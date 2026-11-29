const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9381', '--window-size=800,600', '--user-data-dir=' + path.join(__dirname, 'results', '_xp' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9381/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.text); return r.result.result && r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';const d=document.createElement('div');d.id='xpd';d.style.cssText='position:fixed;inset:0;background:#2c3e5c;display:flex;gap:30px;align-items:center;justify-content:center;z-index:99999';d.innerHTML='<span class="xpet dogx"><img src="assets/items/pet_dogx_anim.png"></span><span class="xpet dogy"><img src="assets/items/pet_dogy_anim.png"></span>';document.body.appendChild(d);return 1})()`);
  await sleep(600);
  const grab = () => ev(`(function(){const c=document.querySelector('.xpet.dogy');const r=c.getBoundingClientRect();const cv=document.createElement('canvas');cv.width=140;cv.height=166;const g=cv.getContext('2d');const img=c.querySelector('img');const m=new DOMMatrixReadOnly(getComputedStyle(img).transform);const fw=r.width;g.drawImage(img,-m.e/ (img.width/ (img.naturalWidth||1)) *0, 0); return Math.round(m.e)+'/'+Math.round(m.f)})()`);
  console.log('t0 transform:', await grab());
  await sleep(640); console.log('t1 transform:', await grab());
  await sleep(640); console.log('t2 transform:', await grab());
  const r1 = await send('Page.captureScreenshot', { format: 'png', clip: { x: 250, y: 180, width: 360, height: 240, scale: 1 } });
  fs.writeFileSync(path.join(__dirname, 'results', '_xpet.png'), Buffer.from(r1.result.data, 'base64'));
  console.log('saved _xpet.png');
  ws.close(); p.kill(); process.exit(0);
})();
