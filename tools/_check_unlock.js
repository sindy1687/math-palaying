// 驗證：全土地開放 + 種子圖走 seed_packets
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9456;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,900', '--user-data-dir=' + path.join(__dirname, 'results', '_ul' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page'); if (!pg) { console.log('NO-TAB'); p.kill(); process.exit(1); }
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { if (await ev(`typeof goFarm==='function'&&typeof LAND_DEFS==='object'`) === true) break; await sleep(400); }
  await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
    document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
    ST.leaves=999999;delete ST.farm;delete ST.farm2;delete ST.farm3;farmData('farm');return 'ok'})()`);
  console.log('tabs:', await ev(`(()=>{goFarm();
    return JSON.stringify({tabs:[...document.querySelectorAll('[data-land]')].map(b=>b.textContent.trim().slice(0,16)),
      locked:[...document.querySelectorAll('[data-land]')].map(b=>b.disabled),
      unlocked:{f:landUnlocked('farm'),f2:landUnlocked('farm2'),f3:landUnlocked('farm3')}});})()`));
  await ev(`document.querySelector('[data-land="farm2"]').click()`); await sleep(300);
  console.log('farm2-shop:', await ev(`(()=>{openShop('FARM');
    const imgs=[...document.querySelectorAll('.shopgrid img,.shop-seed img')].map(i=>i.getAttribute('src')).filter(Boolean);
    return JSON.stringify({n:imgs.length,pk:imgs.filter(s=>s.includes('seed_packets')).length,sample:imgs.slice(0,5)});})()`));
  console.log('fetch:', await ev(`(async()=>{const ps=['LV1/seed-carrot.webp','LV2/seed-cauliflower.webp','LV5/seed-rainbow-tulip.webp','LV5/seed-starlight-berry.webp','LV3/seed-strawberry.webp'];return Promise.all(ps.map(p=>fetch('assets/seed_packets/'+p,{method:'HEAD'}).then(r=>p+':'+r.status).catch(()=>p+':ERR')))})()`));
  p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
