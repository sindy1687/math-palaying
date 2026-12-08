const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(url, PORT, steps) {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + path.join(__dirname, 'results', '_lprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url }); await sleep(3500);
  for (const s of steps) console.log('  ', await ev(s));
  ws.close(); p.kill();
}

(async () => {
  // A. 全新裝置：boot → 登入閘；mock 雲端 bind
  await run('http://localhost:8765/index.html', 9340, [
    `(function(){return 'gate h2='+(document.querySelector('#mbox h2')||{}).textContent+' | btns: '+['lbNew','lbPwIn','lbCode'].map(i=>!!document.getElementById(i)).join(',')})()`,
    `(function(){window.__sy=[];const _t=syTick;syTick=async w=>{__sy.push(w);return 'ok'};gasSend=async d=>d.action==='bind'?{ok:true,code:'K7QM-3XPA'}:{ok:false,err:'x'};document.getElementById('lbNew').click();return 'clicked lbNew'})()`,
    `(function(){return 'profile h2='+(document.querySelector('#mbox h2')||{}).textContent+' nick='+(!!document.getElementById('nick'))})()`,
    `(function(){document.getElementById('nick').value='小測';document.getElementById('okP').click();return 'okP clicked'})()`,
    `(function(){document.getElementById('okName').click();return 'okName clicked'})()`,
    `(async function(){await new Promise(r=>setTimeout(r,900));return 'key h2='+(document.querySelector('#mbox h2')||{}).textContent+' | show='+((document.getElementById('keyShow')||{}).textContent||'')+' | lbCode='+ST.lbCode+' | sy='+JSON.stringify(__sy)})()`,
    `(function(){document.getElementById('keyGo').click();return 'keyGo clicked'})()`,
    `(async function(){await new Promise(r=>setTimeout(r,700));return 'welcome h2='+(document.querySelector('#mbox h2')||{}).textContent+' | wgKey='+(!!document.getElementById('wgKey'))+' | name='+ST.name})()`,
  ]);
  // B. 全新裝置：用金鑰登入（mock claim）→ 找回存檔
  await run('http://localhost:8765/index.html', 9341, [
    `(function(){gasSend=async d=>d.action==='claim'?{ok:true,u:'uXYZ',k:'kXYZ',v:3,rec:{u:'uXYZ',n:'雲端生',a:'bear',g:3,nt:1,x:0}}:{ok:false};document.getElementById('lbCode').click();return 'lbCode clicked -> h2='+(document.querySelector('#mbox h2')||{}).textContent})()`,
    `(function(){document.getElementById('accIn').value='ABCD1234';document.getElementById('accGo').click();return 'accGo clicked'})()`,
    `(async function(){await new Promise(r=>setTimeout(r,1200));return 'after claim: h2='+(document.querySelector('#mbox h2')||{}).textContent+' | name='+ST.name+' | lbCode='+ST.lbCode+' | players='+PL.list.length})()`,
  ]);
  process.exit(0);
})();
