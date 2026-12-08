/* 截徽章詳情卡新版面（已收藏/未收藏） */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9442', '--window-size=760,920', '--user-data-dir=' + path.join(__dirname, 'results', '_bc' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9442/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + (r.result.exceptionDetails.exception || {}).description; return r.result.result.value; };
  const shot = async f => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', f), Buffer.from(s.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  await ev(`(async()=>{const l=document.getElementById('bootLoader');if(l){l.click();await new Promise(r=>setTimeout(r,900))}return 'ok'})()`);
  console.log('got:', await ev(`ST.md={z11:Date.now()};save();try{closeModal()}catch(e){};openForestBadge('z11');'ok'`));
  await sleep(900); await shot('_bcard_got.png');
  console.log('locked:', await ev(`try{closeModal()}catch(e){};openForestBadge('z12');'ok'`));
  await sleep(700); await shot('_bcard_lock.png');
  console.log('errors:', errs.length ? errs : 'none');
  ws.close(); p.kill(); process.exit(0);
})();
