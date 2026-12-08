const { spawn } = require('child_process'); const path = require('path'); const fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9395', '--window-size=430,930', '--force-device-scale-factor=2', '--user-data-dir=' + path.join(__dirname, 'results', '_ss' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9395/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result.result.value; };
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', n), Buffer.from(r.result.data, 'base64')); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  await ev(`(()=>{const F=farmData();['carrot','cabbage','tomato','radish','star'].forEach(k=>F.seeds[k]=3);F.water=99;goFarm();$('#fSeeds').click();return 1})()`); await sleep(1200);
  await shot('_seed_bar.png');
  await ev(`openShop('FARM')`); await sleep(1200); await shot('_seed_shop.png');
  ws.close(); p.kill(); process.exit(0);
})();
