/* 截 NPC 重新編排版：首頁雪米拱門+狐狸小跑、古樹鹿!、港口波波!+指向、通關跳舞列 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9445', '--window-size=560,900', '--user-data-dir=' + path.join(__dirname, 'results', '_shotnp' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9445/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + (r.result.exceptionDetails.exception || {}).description; return r.result.result.value; };
  const shot = async f => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', f), Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  await ev(`try{const l=document.getElementById('bootLoader');if(l)l.click()}catch(e){};try{localStorage.setItem('mfp_seen','1')}catch(e){};try{closeModal()}catch(e){};MB_PREV='1218';'ok'`); await sleep(1000);
  // 1 首頁：狐狸小跑+!，雪米在拱門旁
  await ev(`xqSt().on=1;xqSt().c={};save();goHome();'ok'`); await sleep(1300); await ev(`try{closeModal()}catch(e){};'ok'`); await sleep(300);
  await shot('_np_home.png');
  // 2 首頁：雪米!（mark 已記）
  await ev(`xqSt().c.mark=1;save();goHome();'ok'`); await sleep(800); await shot('_np_home2.png');
  // 3 古樹：鈴鈴!
  await ev(`xqSt().c={mark:1,tree:1};save();xqGo('tree');'ok'`); await sleep(1100); await shot('_np_tree.png');
  // 4 港口：波波!+指向提示
  await ev(`xqSt().c={mark:1,tree:1,bridge:1,port:1,lamp:1};xqSt().out=0;save();xqGo('port');'ok'`); await sleep(1100); await shot('_np_port.png');
  // 5 通關：樹旁跳舞列
  await ev(`xqSt().c={mark:1,tree:1,bridge:1,port:1,lamp:1};xqSt().star=1;xqSt().done=1;save();goHome();'ok'`); await sleep(900); await shot('_np_done.png');
  ws.close(); p.kill(); process.exit(0);
})();
