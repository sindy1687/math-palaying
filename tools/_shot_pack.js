const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,860', '--remote-debugging-port=9369', '--user-data-dir=' + path.join(__dirname, 'results', '_pprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9369/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', 'pack_' + n + '.png'), Buffer.from(r.result.data, 'base64')); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  await ev(`(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;ST.leaves=99999;ST.items=ST.items||{};ST.items.dew=2;ST.items.sun=1;ST.items.rename=1;const F=farmData();F.seeds.carrot=3;F.seeds.tomato=2;F.seeds.pumpkin=1;F.barn.pumpkin=4;F.barn.tomato=6;ST.owned.ch_wood=1;ST.owned.mirror=1;save();goFarm();document.getElementById('mbox').classList.add('hidden');return 1})()`);
  await sleep(3500); await shot('farm');
  await ev(`openBag();'ok'`); await sleep(600); await shot('bag');
  await ev(`openBag('seed');'ok'`); await sleep(400); await shot('seeds');
  ws.close(); p.kill(); process.exit(0);
})();
