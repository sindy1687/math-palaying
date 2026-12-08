const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9377', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_wfw4' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9377/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails) : r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();goHome();return 'ok'})()`);
  await sleep(600);
  const pix = `(function(){var cv=document.getElementById('mbFw');if(!cv)return 'nocv';var g=cv.getContext('2d');var d=g.getImageData(0,0,cv.width,cv.height).data,n=0;for(var i=3;i<d.length;i+=4)if(d[i]>0)n++;return 'cv='+cv.width+'x'+cv.height+' alphaPx='+n+' same='+(cv===window._cv0)})()`;
  console.log('pre :', await ev(`(function(){window._cv0=document.getElementById('mbFw');return 'ok'})()`), await ev(pix));
  console.log('btn :', await ev(`(function(){var b=document.getElementById('mbFwBtn');b.click();return 'clicked'})()`));
  await sleep(400);
  console.log('t400:', await ev(pix));
  await shot('_w_fw.png');
  await sleep(600);
  console.log('t1s :', await ev(pix));
  ws.close(); p.kill(); process.exit(0);
})();
