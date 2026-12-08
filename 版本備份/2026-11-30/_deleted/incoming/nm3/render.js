const { spawn } = require('child_process'); const fs = require('fs'), path = require('path'), os = require('os');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9351, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'pdfr-' + Date.now())}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/incoming/nm3/render.html' });
  for (let i = 0; i < 60 && !(await ev('window.ready||0')); i++) await sleep(500);
  const N = await ev("window.N"); console.log('pages', N); fs.mkdirSync(path.join(__dirname, 'pages'), { recursive: true });
  const from = +(process.argv[2] || 1), to = Math.min(N, +(process.argv[3] || N)), sc = +(process.argv[4] || 1.6);
  const T = {};
  for (let n = from; n <= to; n++) { const d = await ev(`pg(${n},${sc})`); fs.writeFileSync(path.join(__dirname, 'pages', `p${String(n).padStart(3, '0')}.png`), Buffer.from(d.split(',')[1], 'base64')); T[n] = await ev(`txt(${n})`); }
  fs.writeFileSync(path.join(__dirname, 'pages', `text_${from}-${to}.json`), JSON.stringify(T, null, 1)); console.log('done', from, to);
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
