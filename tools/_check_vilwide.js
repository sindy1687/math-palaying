// 驗證：村莊統一橫式地圖 —— 電腦/平板/手機同一畫面
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9389;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1366,860', '--user-data-dir=' + path.join(__dirname, 'results', '_vw' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof goHome==='function'`); if (ok === true) break; await sleep(400); }
  await ev(`document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='小測';ST.avatar='bunny';ST.badges={};ST.villageGuide='done';goHome();'ok'`);
  await sleep(1500);
  const chk = `JSON.stringify({wide:!!document.querySelector('.village-glade-wide'),vb:document.querySelector('.village-glade-map')?.getAttribute('viewBox'),mall:!!document.getElementById('hs-mall'),w:innerWidth+'x'+innerHeight})`;
  console.log('DESKTOP:', await ev(chk));
  const s1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/vilw-desktop.png', Buffer.from(s1.result.data, 'base64'));

  await send('Emulation.setDeviceMetricsOverride', { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true });
  await sleep(800);
  console.log('TABLET :', await ev(chk));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await sleep(800);
  console.log('PHONE  :', await ev(chk));
  const s2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/vilw-phone.png', Buffer.from(s2.result.data, 'base64'));

  // 手機橫放
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
  await sleep(800);
  console.log('PH-LAND:', await ev(chk));
  const s3 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/vilw-phland.png', Buffer.from(s3.result.data, 'base64'));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
