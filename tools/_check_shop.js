const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9467;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,900', '--user-data-dir=' + path.join(__dirname, 'results', '_sh' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page');
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  for (let i = 0; i < 40; i++) { if (await ev(`typeof goShop==='function'`) === true) break; await sleep(400); }
  await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.leaves=999999;return 'ok'})()`);
  // 遷移測試：舊小吃攤資料搬進 shop.slots
  console.log('migrate:', await ev(`(()=>{ST.kitchen={lv:1,xp:0,stoves:[null],dishes:{omelet:2},stall:[{d:'omelet',left:1,t0:Date.now()}]};shopData();return JSON.stringify({slots:ST.shop.slots,stall:ST.kitchen.stall})})()`));
  // 上架：餐點x1、作物x5、動物產出x1、種子x2、道具x1
  console.log('put:', await ev(`(()=>{farmData('farm').barn.carrot=10;farmData('farm').seeds.carrot=3;ranchData().goods.egg=2;ST.items={dew:2};
    shopPut('dish','omelet',1);shopPut('crop','carrot',5);shopPut('good','egg',1);shopPut('seed','carrot',2);shopPut('item','dew',1);
    return JSON.stringify({slots:ST.shop.slots.map(s=>s.t+':'+s.k+':'+s.left),carrotLeft:barnHave('carrot'),dishes:ST.kitchen.dishes,seeds:shopHave('seed','carrot'),dew:ST.items.dew})})()`));
  // 定價與間隔
  console.log('price:', await ev(`JSON.stringify({omelet:[shopUnit('dish','omelet'),shopTierMs(shopUnit('dish','omelet'))/60e3],carrot:[shopUnit('crop','carrot'),shopTierMs(shopUnit('crop','carrot'))/60e3],egg:[shopUnit('good','egg'),shopTierMs(shopUnit('good','egg'))/60e3],seedcarrot:shopUnit('seed','carrot'),dew:shopUnit('item','dew')})`));
  // 快轉售出
  console.log('sell:', await ev(`(()=>{const L=ST.leaves;ST.shop.slots[1].t0=Date.now()-46*60e3;const r=shopTick();
    ST.shop.slots.forEach(s=>{if(s.t==='dish')s.t0=Date.now()-130*60e3});const r2=shopTick();
    return JSON.stringify({first:{sold:r.sold,got:r.got},all:{sold:r2.sold,got:r2.got},gain:ST.leaves-L,xp:ST.shop.xp,left:ST.shop.slots.map(s=>s.left)})})()`));
  // 畫面 + 村莊
  console.log('ui:', await ev(`(()=>{goShop();return JSON.stringify({shelves:document.querySelectorAll('.shelf').length,empty:document.querySelectorAll('.shelf.empty').length})})()`));
  console.log('pick:', await ev(`(()=>{shopPick('fresh');const n=document.querySelectorAll('[data-shput]').length;shopPick('dish');const n2=document.querySelectorAll('[data-shput]').length;return JSON.stringify({fresh:n,dish:n2})})()`));
  console.log('village:', await ev(`(()=>{goHome();return JSON.stringify({store:!!document.getElementById('hs-store'),kitchen:!!document.getElementById('hs-kitchen')})})()`));
  // 升級
  console.log('upgrade:', await ev(`(()=>{ST.shop.xp=100;shopUpgrade();return JSON.stringify({lv:ST.shop.lv,slots:shopLvAt(ST.shop.lv).slots,coins:ST.leaves})})()`));
  p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
