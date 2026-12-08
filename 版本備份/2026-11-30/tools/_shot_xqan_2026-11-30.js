/* 截尋星任務動畫版 NPC：村莊/古樹/港口 兩個時間點各一張，確認連拍在動 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9443', '--window-size=560,900', '--user-data-dir=' + path.join(__dirname, 'results', '_shotan' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9443/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + (r.result.exceptionDetails.exception || {}).description; return r.result.result.value; };
  const shot = async f => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', f), Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  await ev(`try{const l=document.getElementById('bootLoader');if(l)l.click()}catch(e){};try{localStorage.setItem('mfp_seen','1')}catch(e){};try{closeModal()}catch(e){};MB_PREV='1218';'ok'`); await sleep(1000);
  await ev(`xqSt().on=1;xqSt().c={};save();xqGo('village');'ok'`); await sleep(1400);
  console.log('village anim:', await ev(`[...document.querySelectorAll('.xqanim')].map(e=>e.dataset.an+'='+e.dataset.f).join(',')`));
  await shot('_an_v1.png'); await sleep(500);
  console.log('later:', await ev(`[...document.querySelectorAll('.xqanim')].map(e=>e.dataset.f).join(',')`));
  await shot('_an_v2.png');
  await ev(`xqSt().c={mark:1,tree:1};save();xqGo('tree');'ok'`); await sleep(1100); await shot('_an_tree.png');
  await ev(`xqSt().c={mark:1,tree:1,bridge:1,port:1,lamp:1};xqSt().out=1;save();xqGo('port');'ok'`); await sleep(1100); await shot('_an_port.png');
  // 結局跳舞列
  await ev(`xqSt().star=1;xqSt().done=0;save();xqHang&&xqSt().done?0:0;'ok'`);
  await ev(`const q=xqSt();q.done=0;q.star=1;save();xqHang();'ok'`); await sleep(1600); await shot('_an_end.png');
  ws.close(); p.kill(); process.exit(0);
})();
