// 驗證：1) 村莊沒有成果館、留派對消息 2) 活動 chip 直接跳功能 3) 扭蛋可連抽
const { spawn } = require('child_process');
const path = require('path');
const CH = 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9382;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const p = spawn(CH, ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + PORT, '--window-size=1200,800', '--user-data-dir=' + path.join(__dirname, 'results', '_tixprof' + Date.now()), 'http://localhost:8765/index.html'], { stdio: 'ignore' });
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
  const send = (m, p2 = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p2 })) });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description || r.result.exceptionDetails.text); return r.result.result.value; };
  await send('Page.enable');
  for (let i = 0; i < 40; i++) { const ok = await ev(`typeof ST!=='undefined'&&typeof goHome==='function'`); if (ok === true) break; await sleep(400); }
  await ev(`const bl=document.getElementById('bootLoader');if(bl)bl.style.display='none';
document.querySelectorAll('.mbox,#modal').forEach(m=>m.classList.add('hidden'));
ST.name='小測';ST.avatar='bunny';ST.badges={};ST.leaves=500;goHome();'home'`);
  await sleep(1200);
  console.log('village:', await ev(`JSON.stringify({
    ach: !!document.getElementById('hs-ach'),
    party: !!document.getElementById('hs-party'),
    evs: [...document.querySelectorAll('#vilEvents .vil-event')].map(b=>b.textContent.trim().replace(/\s+/g,' ')),
  })`));
  console.log('chip-today:', await ev(`(()=>{
    const b=[...document.querySelectorAll('#vilEvents .vil-event')].find(x=>/今日任務/.test(x.textContent));
    if(!b) return 'no chip'; b.click();
    return 'h2='+(document.querySelector('#mbox h2')||{}).textContent;
  })()`));
  await sleep(400);
  console.log('chip-ball:', await ev(`(()=>{
    closeModal();
    const b=[...document.querySelectorAll('#vilEvents .vil-event')].find(x=>/舞會/.test(x.textContent));
    if(!b) return 'no chip'; b.click();
    return 'h2='+(document.querySelector('#mbox h2')||{}).textContent+' portal='+(!!document.querySelector('.mb-portalbig'));
  })()`));
  await sleep(400);
  console.log('gacha:', await ev(`(async ()=>{
    closeModal(); ST.otter={tix:2,shells:0,taskDay:'',expTix:1,miles:[],last:null,seen:1}; ST.owned={};
    otterGacha();
    const t0=otterSt().tix;
    document.getElementById('otgo').click();
    await new Promise(r=>setTimeout(r,300));
    const sk=document.getElementById('otskip'); if(sk&&!sk.hidden) sk.click(); else await new Promise(r=>setTimeout(r,2300));
    const t1=otterSt().tix, d1=document.getElementById('otgo').disabled;
    document.getElementById('otgo').click();
    await new Promise(r=>setTimeout(r,300));
    const sk2=document.getElementById('otskip'); if(sk2&&!sk2.hidden) sk2.click(); else await new Promise(r=>setTimeout(r,2300));
    const t2=otterSt().tix;
    const res=document.getElementById('otres').textContent.trim().length>0;
    return JSON.stringify({t0,t1,t2,d1,res,busy:OT_BUSY});
  })()`));
  console.log('done'); p.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
