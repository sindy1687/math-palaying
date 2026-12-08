/* 截首頁（舞會期間）找聖誕樹空位 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9442', '--window-size=560,900', '--user-data-dir=' + path.join(__dirname, 'results', '_shoth' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9442/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + (r.result.exceptionDetails.exception || {}).description; return r.result.result.value; };
  const shot = async f => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', f), Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  await ev(`try{const l=document.getElementById('bootLoader');if(l)l.click()}catch(e){};try{closeModal()}catch(e){};try{localStorage.setItem('mfp_seen','1')}catch(e){};'ok'`); await sleep(1500);
  await ev(`try{closeModal()}catch(e){};MB_PREV='1218';if(typeof goHome==='function')goHome();'ok'`); await sleep(1500);
  await ev(`try{closeModal()}catch(e){};'ok'`); await sleep(400);
  await shot('_home_mbx.png');
  console.log('done'); ws.close(); p.kill(); process.exit(0);
})();
