/* 新作物（稻米／小米）驗證：成長階段圖＋農場商店。node tools/_shot_crops.js [rice millet]（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9594; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 420, height: 800, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;ST.leaves=900;
    const F=farmData();F.lv=3;CURLAND='farm';
    const d=document.createElement('div');d.id='tstages';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#cfe6b5;padding:10px;overflow:auto;font:12px sans-serif';
    d.innerHTML=['rice','millet','potato'].map(c=>'<b>'+c+'</b><div style="display:flex;gap:6px;margin-bottom:8px">'+['planted','watering','sprout','half','ripe'].map(ph=>'<div style="width:72px;height:80px;position:relative;display:flex;align-items:flex-end;justify-content:center;background:#a9c98a;border-radius:8px">'+cstage(c,{planted:'seed',watering:'water',sprout:'sprout',half:'half',ripe:'ripe'}[ph],96,ph==='half'?'chalf':'')+'</div>').join('')+'</div>').join('')+'<div style="display:flex;gap:10px">'+seedIcon('rice',64)+seedIcon('millet',64)+cropIcon('rice',48)+cropIcon('millet',48)+'</div>';
    document.body.appendChild(d);return 'ok'})()`));
  await sleep(900); let s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('tools/results/crops_stages.png', Buffer.from(s.result.data, 'base64'));
  console.log(await ev(`(()=>{document.getElementById('tstages').remove();openShop('FARM');return [...document.querySelectorAll('.shop-seed .si b')].map(b=>b.textContent).filter(t=>/稻米|小米/.test(t)).join(',')})()`));
  await ev(`(()=>{const el=[...document.querySelectorAll('.shop-seed .si')].find(e=>/稻米/.test(e.textContent));if(el)el.scrollIntoView({block:'center'})})()`);
  await sleep(700); s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('tools/results/crops_shop.png', Buffer.from(s.result.data, 'base64'));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
