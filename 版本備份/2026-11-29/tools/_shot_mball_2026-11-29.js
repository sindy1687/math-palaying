const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9370', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_mbshot' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9370/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';return 'ok'})()`);
  // 佈滿裝飾的活動主頁（含套裝狐兔）
  await ev(`(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();const m=mbData();m.slots={tl:'branchl',tr:'branchr',tt:'light',trt:'moon',bl:'tree',br:'owl'};m.outfit=1;m.stars=10;m.tasks={lights:1,candy:1,time:1};mballPage()})()`);
  await sleep(400); await shot('_mb_main.png');
  // 裝扮模式
  await ev(`(function(){mballPage(1)})()`); await sleep(300); await shot('_mb_edit.png');
  // 槽位選物窗（標題上方）
  await ev(`(function(){document.querySelector('[data-ms="tt"]').click()})()`); await sleep(300); await shot('_mb_pick.png');
  // 活動商店
  await ev(`(function(){mbShopPage()})()`); await sleep(300); await shot('_mb_shop.png');
  // 任務：點亮燈串
  await ev(`(function(){mbTaskLights()})()`); await sleep(300); await shot('_mb_task.png');
  // 開放前的歡迎卡
  await ev(`(function(){closeModal();welcomeGate()})()`); await sleep(300); await shot('_mb_gate.png');
  ws.close(); p.kill(); process.exit(0);
})();
