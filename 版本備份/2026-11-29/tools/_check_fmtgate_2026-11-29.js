// 驗證「教師管理」密碼閘：已登入老師專區 → 直接進管理頁；未登入 → 顯示密碼閘；
// 以及 fmCxGate：雲端回 key 錯誤時出現密碼重試欄位。
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9364', '--user-data-dir=' + path.join(__dirname, 'results', '_gprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9364/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/' }); await sleep(4000);
  const steps = [
    // 載入檢測學院模組，未登入老師專區 → fmOpen('tch') 應顯示密碼閘
    `(async()=>{localStorage.removeItem('mfv-teach');gasSend=async d=>({ok:false,err:'x'});await loadMod('exam-formal');
      FM_TEACH=false;FM_TPW='';await fmOpen('tch');await new Promise(r=>setTimeout(r,300));
      return 'gate: fmPw='+!!document.getElementById('fmPw')+' fmNew='+!!document.getElementById('fmNew')+' classLogin='+!!document.getElementById('fmClassLogin')})()`,
    // 塞入老師專區 session + mock tkey → fmOpen('tch') 應直接進管理頁
    `(async()=>{localStorage.setItem('mfv-teach',JSON.stringify({tok:'tk',acc:'admin',name:'管理員',admin:true}));
      gasSend=async d=>d.action==='tkey'?{ok:true,k:'cloudpw'}:{ok:true};
      FM_TEACH=false;FM_TPW='';await fmOpen('tch');await new Promise(r=>setTimeout(r,300));
      return 'auto: fmPw='+!!document.getElementById('fmPw')+' fmNew='+!!document.getElementById('fmNew')+' clTeachers='+!!document.getElementById('clTeachers')+' FM_TPW='+FM_TPW})()`,
    // tkey 失敗（舊版後端）→ 退回密碼閘
    `(async()=>{gasSend=async d=>({ok:false,err:'bad action'});TCH_K='';
      FM_TEACH=false;FM_TPW='';await fmOpen('tch');await new Promise(r=>setTimeout(r,300));
      return 'fallback: fmPw='+!!document.getElementById('fmPw')+' fmNew='+!!document.getElementById('fmNew')})()`,
    // fmCxGate：key 錯誤 → 出現密碼輸入框；輸入後重試會更新 FM_TPW 並呼叫 retry
    `(async()=>{window.__re=0;fmCxGate({err:'key'},'📚 雲端檢測卷',()=>{window.__re=1});
      const has=!!document.getElementById('cxPw');
      document.getElementById('cxPw').value='newpw';document.getElementById('cxPwGo').click();
      return 'cxGate: input='+has+' retried='+window.__re+' FM_TPW='+FM_TPW})()`,
    // fmCxGate：其他錯誤 → 維持原本的錯誤訊息＋返回鈕
    `(async()=>{fmCxGate({err:'net'},'📥 學生作答',()=>{});
      return 'other: cxPw='+!!document.getElementById('cxPw')+' cxBk='+!!document.getElementById('cxBk')+' msg='+document.querySelector('#mbox .mnote').textContent.slice(0,12)})()`,
  ];
  for (const s of steps) console.log('  ', await ev(s));
  if (errs.length) console.log('頁面錯誤:', errs.slice(0, 3).join(' | '));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
