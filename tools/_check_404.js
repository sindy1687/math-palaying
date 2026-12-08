/* 抓頁面載入時的 4xx/5xx 請求與 console error。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,900', '--remote-debugging-port=9381', '--user-data-dir=' + path.resolve('tools/results/_nf' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9381/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) console.log(d.params.response.status + ' ' + d.params.response.url);
    if (d.method === 'Network.loadingFailed' && !d.params.canceled) console.log('FAIL ' + (d.params.errorText || '') + ' ' + (d.params.type || ''));
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') console.log('LOG ' + d.params.entry.text.slice(0, 160));
  };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  await send('Network.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(8000);
  console.log('--done--');
  ws.close(); p.kill(); process.exit(0);
})();
