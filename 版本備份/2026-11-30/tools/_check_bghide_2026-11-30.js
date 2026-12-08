/* 驗證：home.bg 被 hide → 地圖保留；swap 到失效圖 → 沿用平日。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9372', '--user-data-dir=' + path.join(__dirname, 'results', '_t2' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9372/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  console.log(await ev(`(async function(){
    const T={id:'tx',name:'x',ver:1,on:{look:1,quest:1},scope:{home:1},items:{'home.bg':{m:'hide'},'vil-pond':{m:'swap','img':'mb/bad_missing.webp'}}};
    const ls=themeLS();ls.drafts={tx:T};ls.live={id:'tx'};themeLSset(ls);
    ST.avatar='fox';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();goHome();await new Promise(r=>setTimeout(r,700));
    const bg=document.querySelector('image[data-ts="home.bg"]');
    const pond=document.querySelector('#hs-pond image.vil-art');
    const chk=(await themeCheck(T)).bad.join(';');
    return 'bgVis='+(bg&&getComputedStyle(bg).display!=='none')
      +' | pondFallback='+(pond&&pond.getAttribute('href').includes('vil-pond'))
      +' | chkBad='+(chk||'none');
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
