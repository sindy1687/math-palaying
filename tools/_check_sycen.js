const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9356', '--user-data-dir=' + path.join(__dirname, 'results', '_sprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9356/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  console.log(await ev(`(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;save();try{document.getElementById('mbox').classList.add('hidden')}catch(e){}syCenter();return 'groups='+document.querySelectorAll('.sygrp').length+' | titles='+[...document.querySelectorAll('.sygt')].map(t=>t.textContent).join(',')+' | btns='+[...document.querySelectorAll('.sygbtns .btn')].map(b=>b.id||b.textContent.trim()).join(',')})()`));
  await ev(`(function(){const m=document.querySelector('.mbox')||document.querySelector('#mbox');const sc=document.querySelector('#mbox .minner')||document.querySelector('.mbox')||m;if(sc)sc.scrollTop=sc.scrollHeight;const mg=document.querySelector('#mbox > div')||document.querySelector('.modal-inner');if(mg)mg.scrollTop=mg.scrollHeight;[...document.querySelectorAll('*')].forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&e.querySelector('.sygrp'))e.scrollTop=e.scrollHeight});return 'scrolled'})()`);
  await sleep(300);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  require('fs').writeFileSync(path.join(__dirname, 'results', 'sycen.png'), Buffer.from(shot.result.data, 'base64'));
  console.log('shot saved');
  ws.close(); p.kill(); process.exit(0);
})();
