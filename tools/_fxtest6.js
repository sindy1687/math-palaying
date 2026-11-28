// 驗證：免費拋竿＋放生觀察獎勵
const { spawn } = require('child_process');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9376;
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
ST.leaves=0;ST.fish=Object.assign(fishSt(),{total:3,dex:{orange:{n:3,best:15}}});
fishOpen();fishCast();fpClear();
const free0=ST.leaves; // 拋竿後應仍為 0
const rnd=Math.random;Math.random=()=>0.9;
FP.state='bite';fishReel();
const sp=FP.sp,btn=document.getElementById('frel')?document.getElementById('frel').textContent:'';
fishFree();Math.random=rnd;
JSON.stringify({afterCast:free0,state:FP.state,fish:sp&&sp.n,r:sp&&sp.r,btn,leaves:ST.leaves})`));
  await sleep(1000);
  console.log(await ev(`document.getElementById('fp-say').textContent`));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/fish-free.png', Buffer.from(shot.result.data, 'base64'));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
