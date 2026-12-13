/* 檢查村莊建築（插畫＋木牌）有沒有互相重疊：node tools/_vil_overlap.js [portrait]（需 node _srv.js） */
const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9616; const sleep = ms => new Promise(r => setTimeout(r, ms));
const portrait = process.argv[2] === 'portrait';
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--window-size=' + (portrait ? '520,1300' : '1024,430'), '--user-data-dir=' + path.resolve(__dirname, 'results', '_bd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs && tabs.length) break; } catch (e) { } await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const P = {}; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.id && P[d.id]) { P[d.id](d); delete P[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; P[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', portrait ? { width: 520, height: 1300, deviceScaleFactor: 1, mobile: false } : { width: 1024, height: 430, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  const r = await send('Runtime.evaluate', { returnByValue: true, expression: `(()=>{const bl=document.getElementById('bootLoader');if(bl)bl.remove();ST.name='測試';ST.nameLocked=1;ST.villageGuide='done';goHome();closeModal();
    const rs=[...document.querySelectorAll('.vil-entry')].map(e=>{const a=e.querySelector('.vil-art'),pl=e.querySelector('.vil-plaque'),A=a?a.getBoundingClientRect():null,Pq=pl.getBoundingClientRect();return {id:e.id,l:Math.min(A?A.left:1e9,Pq.left),r:Math.max(A?A.right:-1e9,Pq.right),t:Math.min(A?A.top:1e9,Pq.top),b:Math.max(A?A.bottom:-1e9,Pq.bottom)}});
    const bad=[];for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i],b=rs[j],ox=Math.min(a.r,b.r)-Math.max(a.l,b.l),oy=Math.min(a.b,b.b)-Math.max(a.t,b.t);if(ox>8&&oy>8)bad.push(a.id+' x '+b.id+' ('+Math.round(ox)+'x'+Math.round(oy)+')')}
    return JSON.stringify({n:rs.length,overlaps:bad})})()` });
  console.log((portrait ? '直式 ' : '寬版 ') + r.result.result.value);
  p.kill(); process.exit(0);
})();
