const { spawn } = require('child_process');
const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9384', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_vl' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9384/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', name), Buffer.from(r.result.data, 'base64')); console.log('saved', name); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();mbPreviewEnter('1218');return 1})()`);
  await sleep(700);
  console.log('residents:', await ev(`'n='+document.querySelectorAll('.mbx-layer .mbres').length+' xmas='+document.querySelectorAll('.mbx-layer .mbres img').length`));
  await shot('_vill_map.png');
  console.log('click fox:', await ev(`(function(){document.querySelector('[data-mbres="fox"]').click();return document.querySelector('#mbox h2').textContent})()`));
  await shot('_vill_modal.png');
  ws.close(); p.kill(); process.exit(0);
})();
