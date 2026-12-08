const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9382', '--user-data-dir=' + path.join(__dirname, 'results', '_px3' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9382/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(400); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC:' + JSON.stringify(r.result.exceptionDetails); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(2500);
  console.log(await ev(`(async()=>{const img=new Image();await new Promise(r=>{img.onload=r;img.src='http://localhost:8765/tools/results/_src/mb_chars.jpg'});const c=document.createElement('canvas');const cw=512,ch=467;c.width=cw;c.height=ch;const g=c.getContext('2d');g.drawImage(img,0,0,cw,ch,0,0,cw,ch);const D=g.getImageData(0,0,cw,ch).data;const samp=(x,y)=>{const i=(y*cw+x)*4;return D[i]+','+D[i+1]+','+D[i+2]};return 'belly:'+samp(300,330)+' ear:'+samp(130,80)+' corner:'+samp(10,10)+' cape:'+samp(200,250)+' face:'+samp(300,120)})()`));
  ws.close(); p.kill(); process.exit(0);
})();
