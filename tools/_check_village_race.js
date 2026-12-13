// 驗證：村莊保留農場、牧場獨立入口與場景返回流程
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9361', '--user-data-dir=' + path.join(__dirname, 'results', '_vprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9361/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  for (const s of [
    `(function(){ST.avatar='bear';ST.name='小測';ST.grade=4;ST.lbCode='K7QM-3XPA';ST.nameLocked=1;save();const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));goHome();return 'setup ok'})()`,
    `(function(){const ids=[...document.querySelectorAll('.vil-entry')].map(e=>e.id);return 'entries='+ids.join(',')})()`,
    `(function(){function route(id){let handler;const add=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(type,fn){if(this.id===id&&type==='click')handler=fn;return add.apply(this,arguments)};goHome();EventTarget.prototype.addEventListener=add;if(!handler)throw new Error('No click handler for '+id);handler({stopPropagation(){}});return SCREEN}const ranchScreen=route('hs-ranch');const ranchBack=!!document.getElementById('fBack');document.getElementById('fBack').click();const closeScreen=SCREEN;const farmScreen=route('hs-farm');const hasRanchLand=!!document.querySelector('[data-land="ranch"]');goHome();return JSON.stringify({ranchScreen,ranchBack,closeScreen,farmScreen,hasRanchLand})})()`,
    `(function(){return 'raceEl='+(!!document.getElementById('hs-race'))+' | raceFn='+(typeof raceOpen)+' | labels='+[...document.querySelectorAll('.vil-label')].map(t=>t.textContent).join('/')})()`,
    `(function(){const errs=[];window.addEventListener('error',e=>errs.push(e.message));return 'errs='+errs.length})()`,
  ]) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})();
