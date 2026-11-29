const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9418', '--user-data-dir=' + path.join(__dirname, 'results', '_xp2' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9418/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  console.log(await ev(`(async()=>{if(!ST.house)ST.house={lv:0,cur:0,rooms:{},pets:{}};ST.house.pets={};await goHouse();await new Promise(r=>setTimeout(r,500));
    MB_PREV='1218';petUpdate();document.querySelector('#hpet [data-pet="xdog"]').click();await new Promise(r=>setTimeout(r,800));
    return 'here='+JSON.stringify(petsHere())+' pets='+[...document.querySelectorAll('.pet')].map(e=>e.dataset.p).join(',')+' roomHTML='+(document.getElementById('room')?document.getElementById('room').innerHTML.length:'-')})()`));
  ws.close(); p.kill(); process.exit(0);
})();
