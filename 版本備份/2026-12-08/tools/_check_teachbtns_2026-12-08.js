/* 檢測卷列表「老師按鈕」驗證：新增/上傳/刪除/一鍵上傳。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--window-size=1280,900', '--remote-debugging-port=9379', '--user-data-dir=' + path.resolve('tools/results/_tb' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9379/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + ((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  await send('Page.enable'); await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4500);

  console.log('== 學生視角（無老師 token）：不該有按鈕 ==');
  console.log(await ev(`(async function(){
    ST.avatar='fox';ST.name='t';ST.grade=3;ST.lbCode='X';ST.nameLocked=1;
    await loadMod('exam-formal'); await fmOpen('list'); await new Promise(r=>setTimeout(r,500));
    return 'newBtn='+!!document.getElementById('fmNewL')+' cxAll='+!!document.getElementById('fmCxAll2')+' cxCards='+document.querySelectorAll('[data-fmcxl]').length+' delCards='+document.querySelectorAll('[data-fmdell]').length;
  })()`));

  console.log('== 老師視角（stub token + tkey）：自動解鎖＋按鈕全出現 ==');
  console.log(await ev(`(async function(){
    TCH.get=()=>({tok:'faketok'}); TCH.call=async()=>({ok:1,k:'fakekey'});
    await fmOpen('list'); await new Promise(r=>setTimeout(r,500));
    return 'newBtn='+!!document.getElementById('fmNewL')+' cxAll='+!!document.getElementById('fmCxAll2')+' cxCards='+document.querySelectorAll('[data-fmcxl]').length+' delCards='+document.querySelectorAll('[data-fmdell]').length;
  })()`));

  console.log('== 點「➕ 新增檢測卷」應開匯入編輯器 ==');
  console.log(await ev(`(async function(){
    document.getElementById('fmNewL').click(); await new Promise(r=>setTimeout(r,400));
    return 'editorOpen='+!!(document.querySelector('#fmEd, .fmed, [id*="fmEd"]')||document.body.innerText.includes('匯入'))+' modalTxt='+(document.querySelector('.modal, #modal')||{innerText:'?'}).innerText.slice(0,60).replace(/\\n/g,'|');
  })()`));
  ws.close(); p.kill(); process.exit(0);
})();
