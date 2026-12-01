const { spawn } = require('child_process'); const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'; const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1900,950', '--remote-debugging-port=9380', '--user-data-dir=' + path.join(__dirname, 'results', '_tw' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9380/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m2, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m2, params: pr })); });
  const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.result.value;
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(6000);
  await ev(`(function(){ST.avatar='fox';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;save();closeModal();goHome();return 1})()`);
  await sleep(9000);
  console.log(await ev(`(function(){const m=document.querySelector('[data-tadd="market1"]');const tr=document.getElementById('xqTree');
    return 'wide='+!!document.querySelector('.village-glade-wide')+' tree='+(tr?tr.style.left+','+tr.style.top+','+tr.style.width:'-')+' market='+(m?m.style.left+','+m.style.top:'-');})()`));
  const s = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(__dirname, 'results', '_xmas_wide.png'), Buffer.from(s.result.data, 'base64'));
  ws.close(); p.kill(); process.exit(0);
})();
