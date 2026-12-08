// 驗證：每日 8 次上限
const { spawn } = require('child_process');
const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9379;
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
ST.leaves=50;ST.fish=Object.assign(fishSt(),{total:3,used:8,day:today(),dex:{orange:{n:3,best:15}}});
fishOpen();'ok'`));
  await sleep(700);
  console.log(await ev(`(()=>{
const btn=document.getElementById('fcast');
const outBtn=btn.textContent.trim(),outDis=btn.disabled,rem=document.getElementById('frem').textContent;
fishCast();const say1=document.getElementById('fp-say').textContent;
const used=ST.fish.used,leaves=ST.leaves;
return JSON.stringify({outBtn,outDis,rem,say1,used,leaves});
})()`));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('tools/results/fish-limit.png', Buffer.from(shot.result.data, 'base64'));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
