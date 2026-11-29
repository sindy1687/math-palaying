const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9373', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_wshot' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9373/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();goHome();return 'ok'})()`);
  // 檢查換裝與煙花狀態
  console.log(await ev(`(function(){return 'open='+mbOpen()+' | eve='+mbEve()+' | mbx='+(!!document.querySelector('.village-glade.mbx'))+' | snow='+(!!document.querySelector('.mbsnow'))+' | mc='+(!!document.querySelector('.mbmc'))+' | fwbtn='+(!!document.getElementById('mbFwBtn'))+' | fwDay='+mbData().fwDay+' | pondImg='+(document.querySelector('#hs-pond .vil-art')||{getAttribute:()=>'?'}).getAttribute('href')+' | plaque='+(document.querySelector('.vil-plaque')||{getAttribute:()=>'?'}).getAttribute('href')})()`));
  await sleep(1200); await shot('_w_home.png');
  // 重播煙花
  await ev(`(function(){document.getElementById('mbFwBtn').click()})()`); await sleep(350); await shot('_w_fw.png');
  // 歡迎卡（已開放→動畫＋進入）
  await ev(`(function(){welcomeGate()})()`); await sleep(300); await shot('_w_gate.png');
  // 大地圖冬季
  await ev(`(function(){closeModal();goWorld();return document.querySelector('.world-picker-art').getAttribute('href')})()`); await sleep(300); await shot('_w_world.png');
  ws.close(); p.kill(); process.exit(0);
})();
