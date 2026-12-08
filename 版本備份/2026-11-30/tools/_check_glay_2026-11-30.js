/* 版面遷移 __fixPageLayout20261130：舊存檔（綿羊未刪）跑一次 gLay 後應被官方版面覆蓋 */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9431', '--user-data-dir=' + path.join(__dirname, 'results', '_gl' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9431/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  console.log('FIXED:', await ev(`JSON.stringify(PAGE_FIXED.homeGlade_L['add:mx1xfmt2'])`));
  // 造舊存檔：旗標全設、綿羊還在（無 del）
  console.log('old-save:', await ev(`(async()=>{
    ST.pageLay = ST.pageLay || {};
    ST.pageLay.homeGlade_L = {"0.0":{"dx":-8,"dy":-7},"__add":[{"k":"pet_sheep","id":"mx1xfmt2","x":608,"y":273,"w":140}],"add:mx1xfmt2":{"s":0.5,"dx":562,"dy":45},"0.1.0.1.0.0":{"dx":17,"dy":-11,"del":1},"0.1.0.2.0.0":{"del":1},"0.1.0.0.0.0":{"del":1},"0.1.0.3.0.0":{"del":1},"0.0.12.0":{"dx":-292,"dy":132}};
    delete ST.pageLay.__fixPageLayout20261130;
    gLay();
    return 'sheep.del=' + ST.pageLay.homeGlade_L['add:mx1xfmt2'].del + ' flag=' + ST.pageLay.__fixPageLayout20261130;
  })()`));
  // 全新玩家（無旗標）：官方版面直接給 → 綿羊帶 del
  console.log('new-save:', await ev(`(async()=>{
    ST.pageLay = {};
    ST.pageLay.home_L = {};
    gLay();
    const s = ST.pageLay.homeGlade_L && ST.pageLay.homeGlade_L['add:mx1xfmt2'];
    return 'sheep=' + JSON.stringify(s) + ' flag=' + ST.pageLay.__fixPageLayout20261130;
  })()`));
  console.log('errors:', errs.length ? errs : 'none');
  p.kill(); process.exit(0);
})();
