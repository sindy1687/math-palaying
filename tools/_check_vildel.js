// 驗證：村莊不再出現 冒險公會(hs-guild) 與 派對消息(hs-party) 標記
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9477;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=520,900', '--user-data-dir=' + path.join(__dirname, 'results', '_vd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break } catch (e) { } await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {};
  ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails); return r.result.result.value; };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' });
  await sleep(4500);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();try{ST.name='測試';ST.nameLocked=1;ST.villageGuide='done';goHome()}catch(e){return 'ERR '+e.message}
    closeModal&&closeModal();
    return JSON.stringify({guild:!!document.getElementById('hs-guild'),party:!!document.getElementById('hs-party'),markers:[...document.querySelectorAll('.vil-entry')].length})})()`));
  await sleep(900);
  await ev(`(()=>{const s=document.querySelector('#screen');if(s)s.scrollTop=s.scrollHeight;window.scrollTo(0,99999);return 1})()`);
  await sleep(500);
  const s = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/vildel.png', Buffer.from(s.result.data, 'base64'));
  console.log('shot ok');
  p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1) });
