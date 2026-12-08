/* 公告牌尋星橫幅除錯 */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9443', '--user-data-dir=' + path.join(__dirname, 'results', '_dbg' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9443/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception ? r.result.exceptionDetails.exception.description : r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  console.log(await ev(`(async()=>{MB_PREV='1218';openBoard('bank1');await new Promise(r=>setTimeout(r,300));
    const h2=[...document.querySelectorAll('h2')].map(h=>h.textContent).join('|');
    return 'bdXq='+!!document.getElementById('bdXq')+' open='+mbOpen()+' h2='+h2+' modalOpen='+document.querySelectorAll('.mbox,.modal,[class*=modal]').length})()`));
  ws.close(); p.kill(); process.exit(0);
})();
