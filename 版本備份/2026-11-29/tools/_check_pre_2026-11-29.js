const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9397', '--user-data-dir=' + path.join(__dirname, 'results', '_cp' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9397/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();goHome();return 1})()`);
  await sleep(500);
  console.log('地圖:', await ev(`'resImgs='+document.querySelectorAll('.mbx-layer .mbres img').length+' resSvg='+document.querySelectorAll('.mbx-layer .mbres svg').length+' arch='+(!!document.getElementById('mbToMarket'))+' snow='+(!!document.querySelector('.mbsnow'))`));
  console.log('海報:', await ev(`(!!document.querySelector('#wgBall .mb-poster img'))+' label='+(document.querySelector('#wgBall small')||{}).textContent`));
  console.log('圖鑑:', await ev(`(function(){openBook('f');return 'villsec='+document.querySelectorAll('.mbvc').length})()`));
  console.log('居民卡:', await ev(`(function(){closeModal();mbResidentInfo('fox');return 'img='+document.querySelectorAll('#mbox .mbres-big img').length+' svg='+document.querySelectorAll('#mbox svg.mbres-big').length+' txt='+$('#mbox .mnote').textContent.slice(0,20)})()`));
  ws.close(); p.kill(); process.exit(0);
})();
