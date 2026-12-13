/* 森林工坊驗證：入口、材料不足／夠、製作、農場擺設。node tools/_shot_workshop.js（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9604; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  const shot = async n => { await sleep(800); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/results/ws_${n}.png`, Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;ST.villageGuide='done';
    ST.farm={lv:3,xp:0,barn:{rice:7,pasture:5,millet:2},seeds:{},deco:{},cans:{basic:1},plots:[],show:{}};ST.ranch={lv:2,xp:0,pens:[],goods:{wool:0},bags:{}};
    goHome();closeModal();const m=!!document.getElementById('hs-workshop');document.getElementById('hs-workshop').dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'marker:'+m+' modal:'+!!document.querySelector('.workshop-m')})()`));
  await shot('before');
  console.log('make1:', await ev(`(()=>{const b=document.querySelector('[data-wmake="strawdeco"]');const dis=b.disabled;ST.farm.barn.rice=7;b.click();const F=farmData('farm');return JSON.stringify({wasDisabled:dis,owned:!!F.deco.strawdeco,rice:barnHave('rice'),pasture:barnHave('pasture')})})()`));
  console.log('make-nomat:', await ev(`(()=>{const b=document.querySelector('[data-wmake="milletbouquet"]');return JSON.stringify({disabled:b.disabled,label:b.textContent})})()`));
  await shot('after');
  console.log('farm:', await ev(`(()=>{closeModal();goFarm();return JSON.stringify([...document.querySelectorAll('.fdi')].map(e=>e.innerHTML.slice(0,60)))})()`)); await shot('farm');
  console.log('deco modal:', await ev(`(()=>{openFarmDeco();return [...document.querySelectorAll('[data-fd] b')].map(b=>b.textContent).join(',')})()`)); await shot('decomodal');
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
