const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9388', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_dbg4' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9388/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails) : r.result.result.value; };
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1400, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6500);
  await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();ST.items={'mb_light':1,'mb_tree':1};mbPreviewEnter('1218');return 'ok'})()`);
  await sleep(500);
  console.log(await ev(`(function(){mbEditHome();return 'ok'})()`));
  await sleep(400);
  console.log(await ev(`(function(){
    var log=[];
    window.addEventListener('click',function(e){log.push('win-cap:'+e.target.className)},true);
    document.addEventListener('click',function(e){log.push('doc-cap:'+e.target.className)},true);
    var b=document.querySelector('.mbx-layer [data-ms="tt"]');
    b.addEventListener('click',function(){log.push('btn-listener')});
    b.click();
    return 'log='+JSON.stringify(log)+' picks='+document.querySelectorAll('[data-pick]').length;
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
