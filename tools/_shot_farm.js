const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9456;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1100,820', '--user-data-dir=' + path.join(__dirname, 'results', '_sf' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { if (await ev(`typeof goFarm==='function'`) === true) break; await sleep(400); }
  await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';closeModal();ST.leaves=99999;const F=farmData('farm');
    F.plots[0]={c:'carrot',t0:Date.now()-1e9,dur:1000,water:true};F.plots[1]={c:'carrot',t0:null,dur:0,water:false};F.plots[9]={c:'tomato',t0:Date.now()-5000,dur:900000,water:true};
    goFarm();return 'ok'})()`);
  await sleep(800);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', 'farm-lands.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('saved'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
