const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9459;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=700,220', '--user-data-dir=' + path.join(__dirname, 'results', '_an' + Date.now()), 'http://localhost:8765/anim-test.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const pg = tabs.find(t => t.type === 'page'); if (!pg) { console.log('NO-TAB'); p.kill(); process.exit(1); }
  const ws = new WebSocket(pg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC'; return r.result.result.value; };
  await send('Page.enable'); await sleep(1500);
  console.log('img:', await ev(`JSON.stringify({ok:document.getElementById('c').complete,w:document.getElementById('c').naturalWidth})`));
  const shot = async f => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); };
  await shot('tools/results/anim-t0.png'); await sleep(700); await shot('tools/results/anim-t1.png');
  const a = fs.readFileSync('tools/results/anim-t0.png'), b = fs.readFileSync('tools/results/anim-t1.png');
  console.log('shots:', a.length, b.length, a.equals(b) ? 'IDENTICAL(no anim?)' : 'DIFFERENT(animating)');
  p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
