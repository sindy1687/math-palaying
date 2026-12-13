const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9620; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `JSON.stringify({lands:Object.fromEntries(Object.entries(LAND_DEFS).map(([k,v])=>[k,{n:v.n,starter:v.starter,unlock:v.unlock||v.lv||null}])),flowers:Object.entries(CROPS).filter(([k,c])=>/sunflower|rose|lavender|daisy|chamomile|tulip|flower|nasturtium|moonlily|flameflower|icelotus/.test(k)||/花|菊|蘭|玫瑰/.test(c.n)).map(([k,c])=>({k,n:c.n,land:c.land||'farm',lv:c.lv,seed:c.seed,h:c.h,y:c.y,sell:c.sell,u:c.u}))})` });
  const o = JSON.parse(r.result.result.value); console.log(JSON.stringify(o.lands)); o.flowers.forEach(c => console.log(`${c.k.padEnd(12)} ${c.n} 土地:${c.land} LV${c.lv} 種子${c.seed} ${c.h}h 收${c.y}${c.u} 賣${c.sell}`));
  p.kill(); process.exit(0);
})();
