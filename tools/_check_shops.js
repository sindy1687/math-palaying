// 驗證：商城拆三間（道具店/家具店/農場用品店）＋作物新賣價
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9386;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=640,1100', '--user-data-dir=' + path.join(__dirname, 'results', '_shp' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof goHome==='function'`); if (ok === true) break; await sleep(400); }
  await ev(`document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='小測';ST.avatar='bunny';ST.badges={};ST.leaves=5000;goHome();'ok'`);
  await sleep(1000);

  const info = `JSON.stringify({h2:document.querySelector('.mbox:not(.hidden) h2, #modal:not(.hidden) h2')?.textContent||'',bimg:document.querySelector('.shopb')?.getAttribute('src')||'',tabs:[...document.querySelectorAll('.shoptabs .tab')].map(b=>b.textContent.trim().slice(0,10)),items:[...document.querySelectorAll('.si b')].map(b=>b.textContent).slice(0,5)})`;

  // 1) 工具列道具店按鈕
  await ev(`document.getElementById('mallBtn').click();'ok'`); await sleep(300);
  console.log('ITEM :', await ev(info));
  // 道具店商品圖
  console.log('ITEM imgs:', await ev(`JSON.stringify([...document.querySelectorAll('.itic img')].map(i=>i.getAttribute('src')))`));
  const s1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/shop-item.png', Buffer.from(s1.result.data, 'base64'));

  // 2) 家具店
  await ev(`openShop('F');'ok'`); await sleep(300);
  console.log('FURN :', await ev(info));

  // 3) 農場用品店
  await ev(`openShop('FARM');'ok'`); await sleep(300);
  console.log('FARM :', await ev(info));
  console.log('FARM pumpkin card:', await ev(`JSON.stringify([...document.querySelectorAll('.si')].find(x=>x.textContent.includes('南瓜'))?.querySelector('.smeta')?.textContent||'')`));
  const s2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/shop-farm.png', Buffer.from(s2.result.data, 'base64'));

  // 4) 新賣價 spot check
  console.log('SELL :', await ev(`JSON.stringify({pumpkin:CROPS.pumpkin.sell,tulip:CROPS.tulip.sell,carrot:CROPS.carrot.sell,onion:CROPS.onion.sell,cabbage:CROPS.cabbage.sell})`));

  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
