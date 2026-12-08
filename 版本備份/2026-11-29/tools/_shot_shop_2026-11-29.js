const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,1100', '--remote-debugging-port=9372', '--user-data-dir=' + path.join(__dirname, 'results', '_ps' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9372/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1100, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  console.log(await ev(`(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;ST.leaves=46;save();openShop('FARM');const m=document.getElementById('mbox');m.classList.remove('hidden');const w=[...document.querySelectorAll('.bsi .smeta span')].map(s=>s.scrollWidth>s.clientWidth+2);return 'overflow='+w.filter(Boolean).length+'/'+w.length})()`));
  await sleep(4000);
  let r = await send('Page.captureScreenshot', { format: 'png',  });
  fs.writeFileSync(path.join(__dirname, 'results', 'shop_boost.png'), Buffer.from(r.result.data, 'base64'));
  ws.close(); p.kill(); process.exit(0);
})();
