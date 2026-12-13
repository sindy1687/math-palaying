const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9466;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1300,780', '--user-data-dir=' + path.join(__dirname, 'results', '_vs' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page'); if (!pg) { p.kill(); process.exit(1); }
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  for (let i = 0; i < 40; i++) { if (await ev(`typeof goHome==='function'`) === true) break; await sleep(400); }
  await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));goHome();return 'ok'})()`);
  await sleep(1200);
  const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync('tools/results/vil-kitchen.png', Buffer.from(r.result.data, 'base64'));
  console.log('markers:', await ev(`JSON.stringify([...document.querySelectorAll('[id^=hs-]')].map(e=>e.id))`));
  p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
