const { spawn } = require('child_process'); const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9394', '--window-size=430,930', '--user-data-dir=' + path.join(__dirname, 'results', '_si' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9394/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + ((r.result.exceptionDetails.exception || {}).description || ''); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);
  const imgRep = `async sel=>{const imgs=[...document.querySelectorAll(sel)];await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));return imgs.map(i=>i.src.split('/').pop()+(i.naturalWidth?'ok':'BAD')).join(',')||'none'}`;
  await ev(`(()=>{const F=farmData();['carrot','cabbage','tomato','radish','star','blueberry'].forEach(k=>F.seeds[k]=3);F.water=99;goFarm();return 1})()`);
  console.log('seedbar:', await ev(`$('#fSeeds').click();(${imgRep})('#fSeedList img')`));
  console.log('shop:', await ev(`openShop('FARM');(${imgRep})('.si img')`));
  console.log('bag seeds:', await ev(`openBag('seed');(${imgRep})('#bagGrid img')`));
  console.log('bag use(cloud):', await ev(`ST.items={};ST.items.cloud=2;openBag('use');(${imgRep})('#bagGrid img')`));
  ws.close(); p.kill(); process.exit(0);
})();
