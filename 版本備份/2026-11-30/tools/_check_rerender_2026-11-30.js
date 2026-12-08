/* 驗證：多張壞圖只觸發一次重繪（修「一直重讀」）。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9373', '--user-data-dir=' + path.join(__dirname, 'results', '_t3' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9373/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  console.log(await ev(`(async function(){
    let n=0; const og=goHome; goHome=function(){ n++; return og.apply(this,arguments); };
    const items={}; ['vil-pond','vil-house','vil-board','vil-shop'].forEach((s,i)=>items[s]={m:'swap',img:'mb/bad_'+i+'.webp'});
    const T={id:'tx',name:'x',ver:1,on:{look:1,quest:1},scope:{home:1},items,adds:[{id:'b1',img:'mb/bad_a.webp',x:10,y:10,w:10,map:'home'}]};
    const ls=themeLS();ls.drafts={tx:T};ls.live={id:'tx'};themeLSset(ls);
    ST.avatar='fox';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;hud();goHome();
    const n0=n; await new Promise(r=>setTimeout(r,2500));
    const addsLeft=document.querySelectorAll('img.tadd').length;
    return 'renders='+(n-n0)+' | addsLeft='+addsLeft;
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
