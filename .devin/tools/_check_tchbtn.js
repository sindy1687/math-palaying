// 驗證 HUD 老師按鈕 → 老師登入表單；FM_TEACH 自動登入捷徑
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9353', '--user-data-dir=' + path.join(__dirname, 'results', '_tprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9353/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(3500);
  const steps = [
    // HUD 老師按鈕存在
    `(()=>{const b=document.getElementById('tchBtn');return 'tchBtn='+(b?b.textContent.trim():'MISSING')})()`,
    // 點按鈕 → mock gasSend → 出現登入表單
    `(()=>{gasSend=async d=>({ok:false,err:'no'});document.getElementById('tchBtn').click();return 'click'})()`,
    `(async()=>{await new Promise(r=>setTimeout(r,600));return 'login h2='+(document.querySelector('#mbox h2')||{textContent:'NONE'}).textContent+' acc='+(!!document.getElementById('tAcc'))})()`,
    // FM_TEACH 捷徑：模擬已過檢測區密碼 → teacherZone 應自動管理員登入
    `(()=>{document.getElementById('mCancel')&&document.getElementById('mCancel').click();closeModal();FM_TEACH=true;FM_TPW='pw';gasSend=async d=>{if(d.action==='tlogin'&&d.acc==='admin')return{ok:true,tok:'tk',acc:'admin',name:'管理員',admin:true};if(d.action==='tstudents')return{ok:true,admin:true,total:0,rows:[]};return{ok:false,err:'?'+d.action}};return 'setup ok'})()`,
    `(async()=>{await teacherZone();await new Promise(r=>setTimeout(r,400));return 'auto-login h2='+(document.querySelector('#mbox h2')||{textContent:'NONE'}).textContent})()`,
  ];
  for (const s of steps) console.log('  ', await ev(s));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
