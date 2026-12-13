/* 雜貨舖「購買／販售」分頁截圖：node tools/_shot_grocery2.js（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9564; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve('tools', 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  const shot = async n => { await sleep(700); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/results/gro2_${n}.png`, Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;ST.leaves=900;ST.kitchen={lv:1,xp:0,stoves:[null],dishes:{soup:3,omelet:1},stall:[]};ST.shop={lv:1,xp:0,slots:[{t:'dish',k:'soup',left:2,t0:Date.now()-60000}]};goGrocery('seed');return 'ok'})()`)); await shot('buy');
  console.log(await ev(`document.querySelector('[data-gm=sell]').click();document.querySelector('.grocery-m').className+' | '+document.querySelectorAll('.shelf').length`)); await shot('sell');
  console.log(await ev(`document.querySelector('[data-gm=buy]').click();!!document.querySelector('.gstabs')`));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
