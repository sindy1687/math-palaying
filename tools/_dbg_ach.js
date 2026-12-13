const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9387', '--user-data-dir=' + path.resolve('tools/results/_da' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9387/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const perrs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') perrs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? "EXC " + JSON.stringify(r.exceptionDetails).slice(0,300) : r.result.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  /* 模擬壞存檔＋有派卷 */
  await ev(`ST.name='x'; ST.nameLocked=1; ST.badges=null; ST.exam={cur:null}; EX_ASG=[{id:'a1',type:'exam',unit:'g4-1',mode:'A',pass:60,n:5}]; true`);
  console.log('openAchieve:', await ev('try{openAchieve(); "opened"}catch(e){"THREW: "+e.message}'));
  console.log('modal:', await ev('document.getElementById("mbox").textContent.slice(0,90)'));
  console.log('stFix via exST:', await ev('Array.isArray(ST.exam.hist)'));
  console.log('pageErrors:', JSON.stringify(perrs.slice(0,4)));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
