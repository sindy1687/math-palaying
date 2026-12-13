/* 委託看板截圖＋功能驗證：node tools/_shot_orders.js（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9580; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve('tools', 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  const shot = async n => { await sleep(800); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`tools/results/ord_${n}.png`, Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;ST.leaves=100;
    const all=o=>Object.fromEntries(Object.keys(o).map(k=>[k,9]));ST.farm={lv:3,xp:0,barn:all(CROPS),seeds:{},deco:{},cans:{},plots:[]};ST.ranch={lv:2,xp:0,pens:[],goods:all(GOODS),bags:{}};ST.kitchen={lv:2,xp:0,stoves:[null,null],dishes:all(RECIPES),stall:[]};ST.shop={lv:1,xp:0,slots:[]};ST.items={};
    goOrders();return JSON.stringify(ST.orders.board.map(o=>({tier:o.tier,reward:o.reward,items:o.items.map(i=>i.t+':'+i.k+'x'+i.n)})))})()`)); await shot('board');
  console.log('math:', await ev(`(()=>{document.querySelector('[data-omath="0"]').click();const o=ST.orders.board[0],it=o.items[0];const ans=shopUnit(it.t,it.k)*it.n;document.querySelector('#ordAns').value=ans+1;document.querySelector('#ordGo').click();const wrong=document.querySelector('#ordMsg').textContent;document.querySelector('#ordAns').value=ans;document.querySelector('#ordGo').click();return JSON.stringify({wrong,bonus:ST.orders.board[0].bonus})})()`));
  console.log('submit:', await ev(`(()=>{const o0=JSON.stringify(ST.orders.board[0]);const before=ST.leaves,o=ST.orders.board[0],pay=ordPay(o);const haveBefore=o.items.map(i=>shopHave(i.t,i.k));document.querySelector('[data-osub="0"]').click();return JSON.stringify({ok:'prev',gain:ST.leaves-before,expect:pay,replaced:JSON.stringify(ST.orders.board[0])!==o0,haveBefore,haveAfter:o.items.map(i=>shopHave(i.t,i.k)),done:ST.orders.done})})()`)); await shot('done');
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
