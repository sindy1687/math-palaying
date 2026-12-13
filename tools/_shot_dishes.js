/* 米食料理驗證：價格＋食譜畫面。node tools/_shot_dishes.js（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9600; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;
    const all=o=>Object.fromEntries(Object.keys(o).map(k=>[k,9]));ST.farm={lv:3,xp:0,barn:all(CROPS),seeds:{},deco:{},cans:{},plots:[]};ST.ranch={lv:2,xp:0,pens:[],goods:all(GOODS),bags:{}};ST.kitchen={lv:3,xp:0,stoves:[null,null,null],dishes:{},stall:[]};
    return Object.keys(RECIPES).map(k=>k+' Lv'+RECIPES[k].lv+' $'+dishSell(k)+' '+RECIPES[k].min+'m').join(' | ')})()`));
  await ev(`recipePick(0);document.querySelector('.mbox').scrollTop=300`); await sleep(900);
  let s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('tools/results/dish_pick1.png', Buffer.from(s.result.data, 'base64'));
  await ev(`(()=>{const b=[...document.querySelectorAll('.rcbook')].find(e=>/森林蔬菜咖哩飯/.test(e.textContent));b.scrollIntoView({block:'center'})})()`); await sleep(500);
  s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('tools/results/dish_pick2.png', Buffer.from(s.result.data, 'base64'));
  console.log(await ev(`(()=>{ST.kitchen.dishes={};recipePick(0);document.querySelector('[data-cook="riceball_plain"]').click();return JSON.stringify({stove:ST.kitchen.stoves[0],rice:barnHave('rice')})})()`));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
