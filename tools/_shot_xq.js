/* 截「失蹤的聖誕星」v2：首頁樹／接任務／港口起點／拖星／亮燈樹／公告橫幅 */
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9441', '--window-size=560,900', '--user-data-dir=' + path.join(__dirname, 'results', '_shot' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9441/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + (r.result.exceptionDetails.exception || {}).description; return r.result.result.value; };
  const shot = async f => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, 'results', f), Buffer.from(s.result.data, 'base64')); };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  await ev(`try{const l=document.getElementById('bootLoader');if(l)l.click()}catch(e){};try{localStorage.setItem('mfp_seen','1')}catch(e){};'ok'`); await sleep(1200);
  // 1 首頁樹（未接任務，有!）
  await ev(`try{closeModal()}catch(e){};MB_PREV='1218';goHome();'ok'`); await sleep(1400); await ev(`try{closeModal()}catch(e){};'ok'`); await sleep(300);
  await shot('_x2_home.png');
  // 2 接任務 modal
  await ev(`xqTreeTap();'ok'`); await sleep(400); await shot('_x2_intro.png'); await ev(`try{closeModal()}catch(e){};'ok'`);
  // 3 公告牌活動卡（完整版）
  await ev(`openBoard('bank1');'ok'`); await sleep(600); await shot('_x2_board.png'); await ev(`try{closeModal()}catch(e){};'ok'`);
  // 3b 進行中：有「目前任務」提示
  await ev(`xqSt().on=1;xqSt().c={mark:1,tree:1};save();openBoard('bank1');'ok'`); await sleep(500); await shot('_x2_boardrun.png'); await ev(`try{closeModal()}catch(e){};'ok'`);
  // 4 港口：五燈+起點按鈕
  await ev(`xqSt().on=1;xqSt().c={mark:1,tree:1,bridge:1,port:1,lamp:1};xqSt().bell=1;save();xqGo('port');'ok'`); await sleep(1100); await shot('_x2_port.png');
  // 5 拿星回首頁：可拖的星星
  await ev(`xqSt().star=1;xqSt().lit=1;xqSt().out=1;save();goHome();'ok'`); await sleep(1200); await shot('_x2_wait.png');
  // 6 完成：亮燈樹
  await ev(`xqSt().done=1;save();goHome();'ok'`); await sleep(1200); await shot('_x2_done.png');
  console.log('done'); ws.close(); p.kill(); process.exit(0);
})();
