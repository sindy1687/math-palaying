const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9395', '--window-size=900,1400', '--user-data-dir=' + path.join(__dirname, 'results', '_fd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9395/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(5000);
  console.log(await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';const l=document.getElementById('loading');if(l)l.style.display='none';ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();mbPreviewEnter('1225');return 'prev='+MB_PREV})()`));
  await sleep(300);
  console.log('imgs:', await ev(`(function(){return _mbFwImgs ? _mbFwImgs.map(i=>i.complete+'/'+i.naturalWidth).join(' ') : 'null'})()`));
  console.log('manual:', await ev(`(function(){try{mbFireworks(4000);return 'called'}catch(e){return 'ERR '+e.message}})()`));
  await sleep(1500);
  console.log(await ev(`(function(){const c=document.getElementById('mbFw');if(!c)return 'no canvas';const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>30)n++;return 'alphaPx='+n})()`));
  console.log('imgs2:', await ev(`(function(){return _mbFwImgs ? _mbFwImgs.map(i=>i.complete+'/'+i.naturalWidth).join(' ') : 'null'})()`));
  ws.close(); p.kill(); process.exit(0);
})();
