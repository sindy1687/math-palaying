// 驗證：拋竿 2 葉子幣、不足擋下、放生領獎勵
const { spawn } = require('child_process');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9378;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,800', 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof fishOpen==='function'`); if (ok === true) break; await sleep(400); }
  console.log(await ev(`const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
ST.leaves=1;ST.fish=Object.assign(fishSt(),{total:3,dex:{orange:{n:3,best:15}}});
fishOpen();'ok'`));
  await sleep(700);
  console.log(await ev(`(()=>{
const poorBtn=document.getElementById('fcast').textContent.trim();
fishCast();const say1=document.getElementById('fp-say').textContent;fpClear();
ST.leaves=50;fpBtn();const okBtn=document.getElementById('fcast').textContent.trim();
fishCast();const afterCast=ST.leaves;fpClear();
const rnd=Math.random;Math.random=()=>0.9;
FP.state='bite';fishReel();
const sp=FP.sp,btn=document.getElementById('frel')?document.getElementById('frel').textContent:'';
fishFree();Math.random=rnd;
return JSON.stringify({poorBtn,say1,okBtn,afterCast,state:FP.state,fish:sp&&sp.n,r:sp&&sp.r,btn,leaves:ST.leaves,bal:document.getElementById('fleaf').textContent});
})()`));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/fish-cost.png', Buffer.from(shot.result.data, 'base64'));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
