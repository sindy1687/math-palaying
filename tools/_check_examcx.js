// 驗證學生端考試入口：歡迎卡 wgExam ＋ openExam 的「☁️ 雲端考試」分頁
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9381', '--user-data-dir=' + path.join(__dirname, 'results', '_xprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9381/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4500);
  const steps = [
    // 建角色跳過閘：直接塞 ST 進 openExam
    `(async()=>{gasSend=async d=>({ok:true,list:[]});ST={name:'小測',nameLocked:1,grade:4,avatar:'bear',sv:{},best:{},daily:null,sign:{},exam:{},items:{},bag:{}};openExam('asg');
      await new Promise(r=>setTimeout(r,400));
      const tabs=[...document.querySelectorAll('[data-ext]')].map(b=>b.dataset.ext);
      return 'tabs='+tabs.join(',')})()`,
    // 點雲端考試分頁：mock fmOpen 存在 → 應直接跳 fmOpen('cloud')
    `(async()=>{window.__fm=null;window.fmOpen=t=>{window.__fm=t;document.querySelector('#mbox h2').textContent='雲端考試卷';
        document.querySelector('#mbox .mbody')&&(document.querySelector('#mbox .mbody').innerHTML='<section id="classroomStudent"></section><div id="fmCloud"></div>');};
      [...document.querySelectorAll('[data-ext]')].find(b=>b.dataset.ext==='cx').click();
      await new Promise(r=>setTimeout(r,200));
      return 'cx→fmOpen='+window.__fm+' h2='+document.querySelector('#mbox h2').textContent})()`,
    // 歡迎畫面 wgExam 卡
    `(async()=>{welcomeGate();await new Promise(r=>setTimeout(r,300));const b=document.getElementById('wgExam');
      if(!b)return 'no wgExam';b.click();await new Promise(r=>setTimeout(r,200));
      return 'wgExam→fmOpen='+window.__fm})()`,
  ];
  for (const s of steps) console.log('  ', await ev(s));
  if (errs.length) console.log('頁面錯誤:', errs.slice(0, 3).join(' | '));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
