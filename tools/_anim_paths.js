const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9640; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `JSON.stringify(Object.keys(ANIMALS).map(k=>({k,path:IMGCH[k]?'IMGCH':k==='capy'?'capy':(typeof CH_MAP!=='undefined'&&CH_MAP[k])?'CH_MAP':'drawn',moods:IMGCH[k]?Object.keys(IMGCH[k]).length:0,frames:IMGCH[k]?[...new Set(Object.values(IMGCH[k]).flat())].length:0})))` });
  JSON.parse(r.result.result.value).forEach(o => console.log(o.k.padEnd(10), o.path.padEnd(7), 'moods:' + o.moods, 'frames:' + o.frames));
  p.kill(); process.exit(0);
})();
