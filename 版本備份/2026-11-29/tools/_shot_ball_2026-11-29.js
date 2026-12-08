const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1024,600', '--remote-debugging-port=9378', '--user-data-dir=' + path.join(__dirname, 'results', '_pb' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9378/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 600, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  console.log(await ev(`(function(){ST.avatar='octo';ST.name='sindy';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;save();if(typeof welcomeGate==='function')welcomeGate();else lbLogin();const el=document.querySelector('.mb-anim');const cs=getComputedStyle(el);return 'bg='+cs.backgroundPosition+' | size='+cs.backgroundSize+' | anim='+cs.animationName+'/'+cs.animationDuration})()`));
  await sleep(2000);
  const r1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', 'ball_a.png'), Buffer.from(r1.result.data, 'base64'));
  const pos1 = await ev(`getComputedStyle(document.querySelector('.mb-anim')).backgroundPosition`);
  await sleep(360);
  const pos2 = await ev(`getComputedStyle(document.querySelector('.mb-anim')).backgroundPosition`);
  const r2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', 'ball_b.png'), Buffer.from(r2.result.data, 'base64'));
  console.log('frame1=' + pos1 + ' | frame2=' + pos2);
  ws.close(); p.kill(); process.exit(0);
})();
