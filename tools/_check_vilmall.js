// 驗證：村莊新增「森林道具店」建築（直式+橫式）＋點擊開道具店
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9387;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1100,640', '--user-data-dir=' + path.join(__dirname, 'results', '_vm' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof goHome==='function'`); if (ok === true) break; await sleep(400); }
  await ev(`document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';ST.name='小測';ST.avatar='bunny';ST.badges={};ST.leaves=500;ST.villageGuide='done';goHome();'ok'`);
  await sleep(1500);
  // 橫式：hs-mall 應存在且有圖
  console.log('WIDE mall:', await ev(`JSON.stringify({el:!!document.getElementById('hs-mall'),img:document.querySelector('#hs-mall .vil-art')?.getAttribute('href'),label:document.querySelector('#hs-mall .vil-label')?.textContent})`));
  const s1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/vil-mall-wide.png', Buffer.from(s1.result.data, 'base64'));
  // 點它 → 道具店
  await ev(`document.getElementById('hs-mall').dispatchEvent(new MouseEvent('click',{bubbles:true}));'ok'`); await sleep(400);
  console.log('CLICK:', await ev(`JSON.stringify({h2:document.querySelector('.mbox:not(.hidden) h2')?.textContent||'',cat:SHOPCAT})`));
  await ev(`closeModal&&closeModal();'ok'`);
  // 直式
  await ev(`document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));goHome();'ok'`); await sleep(1200);
  await ev(`window.dispatchEvent(new Event('resize'));'ok'`); await sleep(300);
  console.log('PORT mall:', await ev(`JSON.stringify({el:!!document.getElementById('hs-mall'),img:document.querySelector('#hs-mall .vil-art')?.getAttribute('href')})`));
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
