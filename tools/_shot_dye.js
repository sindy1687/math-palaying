/* 花卉＋染料驗證：新作物、工坊染料、背包。node tools/_shot_dye.js（需 node _srv.js）→ tools/results/dye_*.png */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9630; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  const shot = async n => { await sleep(900); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/results/dye_${n}.png`, Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;
    ST.farm={lv:3,xp:0,barn:{rice:9,pasture:9,millet:9,mint:9},seeds:{},deco:{},cans:{basic:1},plots:[],show:{}};ST.farm3={lv:5,xp:0,barn:{sunflower:3,rose:2,lavender:1,chamomile:0},seeds:{rose:2},deco:{},cans:{basic:1},plots:[],show:{}};
    ST.items={};goWorkshop();document.querySelector('.mbox').scrollTop=99999;return JSON.stringify({rose:CROPS.rose,land:landOfCrop('rose')})})()`)); await shot('ws');
  console.log(await ev(`(()=>{const b=document.querySelector('[data-dye=dye_red]');const d=b.disabled;b.click();return JSON.stringify({wasDisabled:d,red:ST.items.dye_red,rose:barnHave('rose')})})()`));
  console.log(await ev(`(()=>{const b=document.querySelector('[data-dye=dye_white]');return JSON.stringify({white_disabled:b.disabled,label:b.textContent})})()`));
  await ev(`document.querySelector('.mbox').scrollTop=99999`); await shot('ws2');
  console.log(await ev(`(()=>{openBag('use');return [...document.querySelectorAll('.bgc')].map(b=>b.getAttribute('aria-label')).filter(Boolean).join(',')})()`)); await shot('bag');
  console.log(await ev(`(()=>{const F=farmData('farm3');closeModal();CURLAND='farm3';openShop('FARM');return [...document.querySelectorAll('.shop-seed .si b')].map(b=>b.textContent).filter(t=>/玫瑰|向日葵/.test(t)).join(',')})()`));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
