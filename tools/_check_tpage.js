// 驗證 teacher.html 獨立老師專區頁：載入→登入→總表→明細
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9375', '--user-data-dir=' + path.join(__dirname, 'results', '_pprof' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:9375/json')).json(); if (tabs && tabs.length) break; } catch (e) {} await sleep(300); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (m, pr = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: pr })); });
  const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/teacher.html' }); await sleep(4000);
  const steps = [
    // 自動開登入表單
    `(()=>{return 'h2='+(document.querySelector('#mbox h2')||{textContent:'NONE'}).textContent+' acc='+(!!document.getElementById('tAcc'))+' names='+(typeof MF_LVNAMES)+':'+Object.keys((MF_LVNAMES||{}).banks||{}).length})()`,
    // mock gasSend 並登入
    `(async()=>{gasSend=async d=>{
      if(d.action==='tlogin')return{ok:true,tok:'tk',acc:'admin',name:'管理員',admin:true};
      if(d.tok!=='tk')return{ok:false,err:'login'};
      if(d.action==='tstudents')return{ok:true,admin:true,total:1,now:Date.now(),rows:[{u:'uAAA111',n:'小春',a:'bear',g:3,x:1200,s:45,b:6,c:15,t:Date.now()-3600000,code:true}]};
      if(d.action==='tstu')return{ok:true,u:'uAAA111',n:'小春',code:'K7QM-3XPA',ver:12,updatedAt:new Date().toISOString(),
        data:{name:'小春',grade:3,xp:1200,leaves:88,best:{'place':3,'bank:b111a':0},rec:{'bank:b111a':{plays:4,retry:5,hint:2}},
          daily:{ids:['place'],done:[]},exam:{hist:[{title:'段考',score:80,total:100,items:[{t:'3x4?',g:'11',r:'12',ok:false}]}]},
          nonMath:{badges:{b1:{tier:2,at:Date.now(),n:'偵探',unit:'狐狸'}},sum:{nmu_abc:{acc:45,tier:1}},wq:{a:1,b:2}}},
        led:{xp:1200,coin:88},ops:[]};
      if(d.action==='tdelstu'){window.__tdelSent=d.u+'|'+d.tok;return{ok:true,u:d.u,n:'小春'}}
      if(d.action==='tkey')return{ok:true,k:'EXAMPW'};
      return{ok:false,err:'?'+d.action}};
      document.getElementById('tAcc').value='管理員';document.getElementById('tPw').value='pw';document.getElementById('tGo').click();
      await new Promise(r=>setTimeout(r,500));return 'home h2='+document.querySelector('#mbox h2').textContent})()`,
    // 總表 → 明細
    `(async()=>{await new Promise(r=>setTimeout(r,400));const rows=document.querySelectorAll('[data-tstu]');if(!rows.length)return 'no rows';
      rows[0].click();await new Promise(r=>setTimeout(r,500));const p=document.getElementById('tPanel'),t=p.textContent;
      return 'stu: 名稱解析='+(t.includes('松鼠數字樹洞')?'✓AREAS':'✗')+(t.includes('4-1-1 一億以內的數')?'✓BANK':'✗')+' 金鑰='+(t.includes('K7QM')?'✓':'✗')+' 錯題明細='+(t.includes('學生答')?'✓':'✗')+' wq='+(t.includes('錯題待回訪 2')?'✓':'✗')})()`,
    // 管理員刪除學生：明細→刪除鈕→確認→tdel 送出→回總表
    `(async()=>{const b=document.getElementById('tDel');if(!b)return 'no tDel';b.click();await new Promise(r=>setTimeout(r,120));
      const box=document.getElementById('tDelBox'),ok=box.textContent.includes('小春');document.getElementById('tDelYes').click();
      await new Promise(r=>setTimeout(r,500));return 'del: 確認框='+ok+' tdel='+window.__tdelSent+' 回總表='+(document.querySelectorAll('[data-tstu]').length>0)})()`,
    // 檢測分頁：兩張卡＋獨立頁提示（openExam 不存在時）
    `(async()=>{document.getElementById('tTabX').click();await new Promise(r=>setTimeout(r,300));
      const p=document.getElementById('tPanel');return 'exam: 正式='+(!!document.getElementById('txFm'))+' 冒險='+(!!document.getElementById('txAdv'))+' 提示='+(p.textContent.includes('請在遊戲中開啟')||p.textContent.includes('在遊戲裡開啟'))})()`,
  ];
  for (const s of steps) console.log('  ', await ev(s));
  if (errs.length) console.log('頁面錯誤:', errs.slice(0, 3).join(' | '));
  ws.close(); p.kill(); process.exit(0);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
