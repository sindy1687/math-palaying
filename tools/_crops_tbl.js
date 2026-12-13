const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9586; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `JSON.stringify(Object.entries(CROPS).filter(([k,c])=>(c.land||'farm')==='farm').map(([k,c])=>({k,n:c.n,lv:c.lv,seed:c.seed,h:c.h,y:c.y||1,u:c.u,sell:c.sell,net:+(((c.sell*(c.y||1))-c.seed)/c.h).toFixed(1)})))` });
  JSON.parse(r.result.result.value).forEach(c => console.log(`${c.k.padEnd(11)} ${c.n.padEnd(5)} LV${c.lv} 種子${String(c.seed).padStart(4)} ${String(c.h).padStart(3)}h 收${c.y}${c.u || ''} 賣${String(c.sell).padStart(4)} 淨利/hr ${c.net}`));
  p.kill(); process.exit(0);
})();
