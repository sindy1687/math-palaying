const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9371', '--user-data-dir=' + path.join(__dirname, 'results', '_pd' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9371/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  console.log(await ev(`(function(){ST.avatar='bear';ST.name='小測';save();hud();const a=document.getElementById('meAvatar');const sv=a.querySelector('svg'),im=a.querySelector('img');const cs=getComputedStyle(sv);const ci=getComputedStyle(im);return JSON.stringify({sv:!!sv,svZ:cs.zIndex,svPos:cs.position,imZ:ci.zIndex,svRect:sv.getBoundingClientRect(),inner:a.innerHTML.slice(0,120)})})()`));
  ws.close(); p.kill(); process.exit(0);
})();
