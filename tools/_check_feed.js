/* 雞改吃小米／稻米驗證：node tools/_check_feed.js（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9602; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=420,800', '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4300);
  console.log(await ev(`(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;
    const A=LIVESTOCK.chicken,log=[];const run=(label,barn)=>{ST.farm={lv:3,xp:0,barn,seeds:{},deco:{},cans:{},plots:[]};ST.ranch={lv:2,xp:0,pens:[{a:'chicken',st:'idle',t0:0}],goods:{},bags:{}};const s=feedSrc(A,'chicken');const b0=JSON.stringify(barn);if(s)feedTake(A,'chicken',s);log.push(label+' -> '+s+' | '+JSON.stringify(ST.farm.barn))};
    run('玉米+小米+稻米',{corn:1,millet:5,rice:5});run('小米3(夠)',{millet:3});run('小米2(不夠)',{millet:2});run('稻米4',{rice:4});run('稻米3(不夠)',{rice:3});run('小米2+稻米4',{millet:2,rice:4});
    return log.join(' | ')})()`));
  p.kill(); process.exit(0);
})();
