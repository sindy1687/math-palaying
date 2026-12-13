// 截圖：商城道具店兩張券 + 釣魚池券數顯示
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9381;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1100,750', '--user-data-dir=' + path.join(__dirname, 'results', '_tixprof' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof openShop==='function'`); if (ok === true) break; await sleep(400); }
  await ev(`const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
ST.leaves=500;ST.items={fishtix:2};ST.otter={tix:1,shells:0,taskDay:'',expTix:0,miles:[],last:null,seen:1};openShop('I');'ok'`);
  await sleep(600);
  const s1 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/tix-shop.png', Buffer.from(s1.result.data, 'base64'));
  await ev(`closeModal();fishOpen();'ok'`);
  await sleep(600);
  const s2 = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/tix-pond.png', Buffer.from(s2.result.data, 'base64'));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
