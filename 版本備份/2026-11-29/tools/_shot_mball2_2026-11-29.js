const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9371', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_mbshot2' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9371/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();return 'ok'})()`);
  // 歡迎卡（未開放 → 傳送門）
  await ev(`(function(){welcomeGate()})()`); await sleep(400); await shot('_mb2_gate.png');
  // 活動介紹（傳送門大圖）
  await ev(`(function(){closeModal();mbIntro()})()`); await sleep(300); await shot('_mb2_intro.png');
  // 任務公告牌（完成 3 項 → 獎章）
  await ev(`(function(){const m=mbData();m.tasks={lights:1,candy:1,time:1};m.outfit=1;m.stars=10;mbTasksPage()})()`); await sleep(300); await shot('_mb2_tasks.png');
  // 活動商店（含新裝飾）
  await ev(`(function(){mbShopPage()})()`); await sleep(300); await shot('_mb2_shop.png');
  // 活動主頁（標題橫幅＋星星計數器＋新裝飾拱門）
  await ev(`(function(){const m=mbData();m.slots={tl:'wreath',tr:'branchr',tt:'garland',trt:'lantern',bl:'farm',br:'bunarch'};mballPage()})()`); await sleep(400); await shot('_mb2_main.png');
  // 冬季大地圖（強制 open 測試用 worldSVG 直接 render）
  await ev(`(function(){closeModal();goWorld();return 'bg='+document.querySelector('.world-picker-art').getAttribute('href')})()`);
  await sleep(400); await shot('_mb2_world.png');
  ws.close(); p.kill(); process.exit(0);
})();
