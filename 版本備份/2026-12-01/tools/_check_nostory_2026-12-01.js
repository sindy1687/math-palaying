/* 驗證：第一章文字劇本已整體移除。需 node _srv.js */
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9373', '--user-data-dir=' + path.join(__dirname, 'results', '_ns' + Date.now()), 'about:blank'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:9373/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (me, pa = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: me, params: pa })); });
  const ev = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result.exceptionDetails ? 'EXC ' + ((r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description) || r.result.exceptionDetails.text) : r.result.result.value; };
  const errs = [];
  await send('Runtime.enable'); await send('Page.enable');
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.text); });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html' }); await sleep(4000);
  console.log('== 首頁初始 ==');
  console.log(await ev(`(function(){
    ST.avatar='fox';ST.name='t';ST.grade=4;ST.lbCode='X';ST.nameLocked=1;ST.ch1Read=0;ST.q1=undefined;
    const a=[];
    a.push('storyBox='+!!document.getElementById('storyBox'));
    const h=document.getElementById('questHud');a.push('hudVisible='+(h?getComputedStyle(h).display!=='none':'noElem'));
    a.push('hudText='+JSON.stringify((document.getElementById('questHudPanel')||{}).textContent||''));
    goHome();return a.join(' | ');
  })()`));
  await sleep(800);
  console.log('== 點公告牌（應開公告不應出劇情對話） ==');
  console.log(await ev(`(function(){
    const b=document.getElementById('hs-board'); if(!b) return 'no hs-board';
    try{ b.dispatchEvent(new MouseEvent('click',{bubbles:true})); }catch(e){ return 'THROW '+e.stack; }
    const qt=document.querySelector('.qtalk');
    const modalTxt=(document.querySelector('#modal .mbox,#modal')||{}).innerText||'';
    return 'qtalk='+!!qt+' | modalHas='+JSON.stringify(modalTxt.slice(0,60));
  })()`));
  console.log('== 公會任務書面板 ==');
  console.log(await ev(`(function(){
    closeModal();
    try{ advGuildQuestPanel(); }catch(e){ return 'EXC '+e.message; }
    const t=document.querySelector('#modal').innerText;
    return 'has主線='+/主線|第一章|小松鼠/.test(t)+' | tabs='+JSON.stringify([...document.querySelectorAll('[data-qbtab]')].map(x=>x.textContent))+' | qtalk='+!!document.querySelector('.qtalk');
  })()`));
  console.log('== 函式存活檢查 ==');
  console.log(await ev(`['qHud','qstBook','qstTurnIn','qTalk','advGuildQuestPanel','advGuild','advMap','advBattle','advKitchen','advForge'].map(f=>f+':'+(typeof window[f])).join(' | ')`));
  console.log('== page errors ==', errs.length ? errs.join('; ') : '(none)');
  ws.close(); p.kill(); process.exit(0);
})();
