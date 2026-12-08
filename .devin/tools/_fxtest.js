// 真圖家具渲染驗證
const { spawn } = require('child_process');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9369;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,800', 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await sleep(4500);
  console.log(await ev(`const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
ST.house={lv:1,cur:0,rooms:{lv1:[{id:'lilysofa',c:0,r:1},{id:'moonbed',c:2,r:1},{id:'moonbox',c:0,r:0},{id:'koifount',c:3,r:1},{id:'startank',c:1,r:2},{id:'bubbletank',c:2,r:0},{id:'keepsake',c:3,r:0},{id:'badgerack',x:600,y:60},{id:'fishrack',c:4,r:1},{id:'mailbox',c:0,r:2},{id:'memoboard',x:120,y:60},{id:'camera',c:2,r:2},{id:'partywall',x:400,y:40},{id:'stage',c:3,r:2},{id:'acornbed',c:4,r:2},{id:'berrybowl',c:1,r:0},{id:'flowerpot',c:4,r:0},{id:'shellchime',x:280,y:50}]},pets:{cat:{home:true}}};
['lilysofa','moonbed','moonbox','koifount','startank','bubbletank','keepsake','badgerack','fishrack','mailbox','memoboard','camera','partywall','stage','acornbed','berrybowl','flowerpot','shellchime'].forEach(k=>ST.owned[k]=1);
ST.fish={dex:{koi:{n:1,best:22}},total:1};
const it=ST.house.rooms.lv1.find(p=>p.id==='startank');it.fish='f03';it.bg='night';it.night=1;
const it2=ST.house.rooms.lv1.find(p=>p.id==='bubbletank');it2.fish='f03';
HMODE='view';goHouse();'ok'`));
  await sleep(2200);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/fui-room.png', Buffer.from(shot.result.data, 'base64'));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
