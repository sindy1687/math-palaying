const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9385', '--user-data-dir=' + path.resolve('tools/results/_dg' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9385/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? "EXC " + JSON.stringify(r.exceptionDetails).slice(0,300) : r.result.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  console.log('examBtn exists:', await ev('!!document.getElementById("examBtn")'));
  console.log('open exam:', await ev(`(async () => { ST.name = 'test'; ST.nameLocked = 1; document.getElementById('examBtn').click(); await loadMod('exam-formal'); return 'loaded:' + (typeof fmOpen); })()`));
  await sleep(2500);
  console.log('screen:', await ev('document.getElementById("screen").textContent.slice(0,150)'));
  console.log('modal:', await ev('document.getElementById("mbox").textContent.slice(0,60)'));
  console.log('tabs:', await ev('[...document.querySelectorAll(".fmhub-title, .fmtb")].map(e=>e.textContent.trim()).join("|")'));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e); process.exit(1); });
