// 驗證：10 種新作物進 CROPS、種子店依農場等級解鎖鎖顯示、階段圖與賣價正確
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9385;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,800', '--user-data-dir=' + path.join(__dirname, 'results', '_crprof' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof CROPS!=='undefined'&&typeof openShop==='function'`); if (ok === true) break; await sleep(400); }
  console.log('data:', await ev(`(()=>{const ks=['spinach','scallion','celery','okra','basil','chili','soursop','mango','starfruit','icegrape'];
return JSON.stringify(ks.map(k=>{const c=CROPS[k];return k+':'+(c?c.n+' lv'+c.lv+' s'+c.seed+' h'+c.h+' y'+c.y+' sell'+c.sell:'MISSING')}))})()`));
  console.log('shop:', await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
ST.leaves=99999;delete ST.farm;farmData();ST.farm.lv=5;farmData();openShop('FARM');
const names=[...document.querySelectorAll('.shop-seed .si b')].map(b=>b.textContent).filter(t=>/菠菜|青蔥|芹菜|秋葵|羅勒|辣椒|釋迦|芒果|楊桃|冰晶/.test(t));
const imgs=[...document.querySelectorAll('.shop-seed img')].filter(i=>/crop-(spinach|scallion|celery|okra|basil|chili|soursop|mango|starfruit|icegrape)/.test(i.src)).length;
const sells=[...document.querySelectorAll('.shop-seed .si')].map(s=>s.textContent).filter(t=>/菠菜種子|冰晶葡萄種子/.test(t)).map(t=>(t.match(/每.賣\s*\d+/)||['NO-MATCH'])[0]);
const locks=[...document.querySelectorAll('.shop-seed .si')].filter(s=>/菠菜/.test(s.textContent)).length;
return JSON.stringify({names,imgs,sells});})()`));
  await sleep(600);
  console.log('icons:', await ev(`(()=>{const ic=document.querySelector('.shop-seed img[src*="crop-spinach-ripe"]');
return JSON.stringify({spinachImg:!!ic,natural:ic?ic.naturalWidth:0});})()`));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
