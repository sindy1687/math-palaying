const { spawn } = require('child_process'); const path = require('path'), os = require('os');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9500 + Math.floor(Math.random()*300), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const [src, x, y, w, h, cell] = process.argv.slice(2);
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(os.tmpdir(), 'pdfr-' + Date.now())}`, `--remote-debugging-port=${PORT}`, 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,300)); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/incoming/nm3/crop.html' });
  for (let i = 0; i < 30 && !(await ev('window.cellScan?1:0')); i++) await sleep(300);
  const o = JSON.parse(await ev(`cellScan('pages/${src}',${x},${y},${w},${h},${cell||22})`));
  o.forEach((g, i) => {
    const cs = g.pts.map(p => p[0]), rs = g.pts.map(p => p[1]);
    const us = [...new Set(cs)].sort((a, b) => a - b), vs = [...new Set(rs)].sort((a, b) => a - b);
    const rows = vs.map(v => us.map(u => g.pts.some(p => Math.abs(p[0]-u)<6 && Math.abs(p[1]-v)<6) ? '1' : '0').join(''));
    console.log(`grp${i+1} cells=${g.cells} box=${g.box} map=${JSON.stringify(rows)}`); });
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
