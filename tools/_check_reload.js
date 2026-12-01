/* 重現「一直重讀」：已登入角色開 ?tpv= 預覽，統計整頁載入/對話框開關/重繪次數。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL0 = process.argv[2] || 'index.html?tpv=xmas2026';
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1200,800', '--remote-debugging-port=9374', '--user-data-dir=' + path.join(__dirname, 'results', '_t4' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9374/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0, loads = 0; const pend = {}, logs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Page.loadEventFired') loads++;
    if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map(a => a.value).join(' ')); };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + JSON.stringify(r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  // 1) 先建立已登入角色（模擬使用者本機 sindy 的狀態）
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  await ev(`(function(){ ST.avatar='fox';ST.name='sindy';ST.grade=4;ST.lbCode='X1';ST.nameLocked=1;save(); return 1; })()`);
  // 2) 每次文件載入時裝監測器
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__c={modalOpen:0,setScreen:0,home:0};
    document.addEventListener('DOMContentLoaded',()=>{ const m=document.getElementById('modal'); if(m) new MutationObserver(()=>{ if(!m.classList.contains('hidden')) __c.modalOpen++; }).observe(m,{attributes:true,attributeFilter:['class']});
      const sc=document.getElementById('screen'); if(sc) new MutationObserver(()=>__c.setScreen++).observe(sc,{childList:true}); });` });
  loads = 0;
  await send('Page.navigate', { url: 'http://localhost:8765/' + URL0 });
  const snaps = [];
  for (let s = 0; s < 15; s++) { await sleep(1000); snaps.push(await ev(`JSON.stringify({t:${s + 1},scr:typeof SCREEN!=='undefined'?SCREEN:'-',modal:!document.getElementById('modal').classList.contains('hidden'),...window.__c})`)); }
  console.log('pageLoads=' + loads); snaps.forEach(x => console.log(x));
  console.log('console:', logs.filter(l => /theme|重|reload|error/i.test(l)).slice(0, 10).join('\n'));
  ws.close(); p.kill(); process.exit(0);
})();
