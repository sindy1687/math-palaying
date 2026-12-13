/* 工坊三件擺設都有圖的版面：node tools/_shot_ws2.js（需 node _srv.js）→ tools/results/ws2_*.png */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9612; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  const shot = async n => { await sleep(900); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/results/ws2_${n}.png`, Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;
    ST.farm={lv:3,xp:0,barn:{rice:30,pasture:30,millet:30,mint:30},seeds:{},deco:{fence:1,lamp:1},cans:{basic:1},plots:[],show:{}};ST.ranch={lv:2,xp:0,pens:[],goods:{wool:9},bags:{}};
    goWorkshop();return 'ok'})()`)); await shot('ws_all');
  await ev(`['strawdeco','scarecrow','milletbouquet'].forEach(k=>workshopMake(k))`); await ev(`document.querySelector('.mbox').scrollTop=0`); await shot('ws_done');
  await ev(`(()=>{closeModal();goFarm();const d=document.querySelector('.fdi');d&&d.scrollIntoView({block:'center'})})()`); await shot('farm');
  await ev(`openFarmDeco()`); await shot('decomodal');
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
