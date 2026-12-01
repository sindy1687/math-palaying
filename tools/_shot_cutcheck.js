/* 批次裁切後視覺抽查：首頁／舞會頁／農場／釣魚池 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,800', '--remote-debugging-port=9441', '--user-data-dir=' + path.join(__dirname, 'results', '_sc' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9441/json')).json(); if (tabs.length) break; } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  await sleep(4500);
  await ev(`document.getElementById('bootLoader')&&document.getElementById('bootLoader').click();'x'`);
  await sleep(1200);
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', 'cut-' + name + '.png'), Buffer.from(r.result.data, 'base64')); console.log('shot', name); };
  await shot('home');
  await ev(`localStorage.setItem('MB_PREV','1218');location.reload();'x'`); await sleep(4000);
  await ev(`document.getElementById('bootLoader')&&document.getElementById('bootLoader').click();'x'`); await sleep(1200);
  await shot('home-prev');
  await ev(`try{mballPage&&mballPage()}catch(e){};'x'`); await sleep(1500); await shot('mball');
  await ev(`try{farmOpen&&farmOpen()}catch(e){};'x'`); await sleep(1500); await shot('farm');
  await ev(`try{closeModal&&closeModal();fpOpen&&fpOpen()}catch(e){};'x'`); await sleep(1500); await shot('pond');
  ws.close(); p.kill(); process.exit(0);
})();
