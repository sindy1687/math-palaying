/* 量寬版村莊各標記位置：node tools/_rects.js [noGrocery]（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9560; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=1024,430', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 430, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;ST.villageGuide='done';
    ${process.argv[2] === 'noGrocery' ? "VILLAGE_LOCATIONS.splice(VILLAGE_LOCATIONS.findIndex(l=>l[0]==='hs-grocery'),1);" : ''}goHome();closeModal();
    return [...document.querySelectorAll('.vil-entry')].map(e=>{const r=e.getBoundingClientRect();return e.id+' x'+Math.round(r.left)+'-'+Math.round(r.right)+' y'+Math.round(r.top)+'-'+Math.round(r.bottom)}).join(' | ')})()`));
  p.kill(); process.exit(0);
})();
