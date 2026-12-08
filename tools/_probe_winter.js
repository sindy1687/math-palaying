const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9376', '--user-data-dir=' + path.join(__dirname, 'results', '_wprobe' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9376/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  console.log(await ev(`'vilArt='+typeof mbVilArt+' | open='+mbOpen()+' | ret='+(typeof mbVilArt==='function'?mbVilArt('vil-pond'):'?')`));
  console.log(await ev(`(function(){const s=document.getElementById('splash');if(s)s.style.display='none';ST.avatar='bear';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();closeModal();goHome();return 'pond='+(document.querySelector('#hs-pond .vil-art')||{getAttribute:()=>'?'}).getAttribute('href')+' | mbx='+(!!document.querySelector('.village-glade.mbx'))+' | layer='+(!!document.querySelector('.mbx-layer'))})()`));
  ws.close(); p.kill(); process.exit(0);
})();
